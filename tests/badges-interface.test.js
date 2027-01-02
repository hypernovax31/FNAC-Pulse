import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import React from 'react';
import TestRenderer from 'react-test-renderer';
import { build } from 'esbuild';
import { BADGES } from '../src/badges.js';
const require = createRequire(import.meta.url),
  { act } = TestRenderer;
const bundled = await build({
  entryPoints: ['src/Badges.jsx'],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  write: false,
  external: ['react', 'lucide-react'],
  plugins: [
    {
      name: 'badges-mock',
      setup(b) {
        b.onResolve({ filter: /^\.\/api$/ }, () => ({ path: 'api', namespace: 'fake' }));
        b.onLoad({ filter: /^api$/, namespace: 'fake' }, () => ({
          contents: 'export const api=(...args)=>globalThis.__badgeApi(...args);',
        }));
        b.onResolve({ filter: /^\.\/Admin$/ }, () => ({ path: 'modal', namespace: 'fake' }));
        b.onLoad({ filter: /^modal$/, namespace: 'fake' }, () => ({
          contents: `import React from 'react';export function Modal({title,children,onClose}){return React.createElement('section',{'aria-label':title},React.createElement('button',{onClick:onClose},'Fermer'),children)}`,
        }));
      },
    },
  ],
  logLevel: 'silent',
});
const mod = { exports: {} };
new Function('module', 'exports', 'require', bundled.outputFiles[0].text)(
  mod,
  mod.exports,
  require,
);
const { Medal, BadgeCollection, BadgeDialog, useBadges } = mod.exports;
const text = (n) =>
  typeof n === 'string' ? n : !n ? '' : Array.isArray(n) ? n.map(text).join('') : text(n.children);
const award = {
  id: 'first',
  obtainedAt: '2026-10-26T10:05:30Z',
  validatedAt: '2026-10-26T10:05:40Z',
  sellerName: 'Florent',
  storeName: 'Fnac Bordeaux Lac',
  sellerId: 1,
  storeId: 'A',
};

test('Médaillon : recto, gravure personnalisée, glissement 360° et rotation clavier', async () => {
  let tree;
  try {
    await act(async () => {
      tree = TestRenderer.create(React.createElement(Medal, { badge: BADGES[0], award }));
    });
    assert.match(text(tree.toJSON()), /Florent/);
    assert.match(text(tree.toJSON()), /Fnac Bordeaux Lac/);
    assert.match(text(tree.toJSON()), /11:05:30/);
    const stage = () => tree.root.findByProps({ className: 'medal-stage' }),
      object = () =>
        tree.root.findAll((n) => String(n.props.className || '').startsWith('medal-object'))[0];
    await act(async () =>
      stage().props.onPointerDown({
        clientX: 0,
        clientY: 0,
        pointerId: 1,
        currentTarget: { setPointerCapture() {} },
      }),
    );
    await act(async () => stage().props.onPointerMove({ clientX: 360 / 1.05, clientY: 0 }));
    assert.equal(object().props.style.transform, 'rotateX(0deg) rotateY(360deg)');
    await act(async () => stage().props.onPointerUp());
    await act(async () => stage().props.onKeyDown({ key: 'ArrowRight', preventDefault() {} }));
    assert.equal(object().props.style.transform, 'rotateX(0deg) rotateY(390deg)');
    assert.equal(tree.root.findAllByProps({ className: 'medal-edge' }).length, 64);
  } finally {
    if (tree) await act(async () => tree.unmount());
  }
});
test('Collection : 31 modèles, badges verrouillés et accès aux gravures des acquis', async () => {
  let tree;
  try {
    await act(async () => {
      tree = TestRenderer.create(
        React.createElement(BadgeCollection, {
          awards: [award],
          total: 1,
          onClose() {},
          onRetry() {},
        }),
      );
    });
    const tiles = tree.root.findAll((n) =>
      String(n.props.className || '')
        .split(' ')
        .includes('badge-tile'),
    );
    assert.equal(tiles.length, 32);
    assert.equal(tiles.filter((t) => !t.props.disabled).length, 1);
    await act(async () => tiles.find((t) => !t.props.disabled).props.onClick());
    assert.match(text(tree.toJSON()), /Florent/);
  } finally {
    if (tree) await act(async () => tree.unmount());
  }
});
test('Obtention : file successive, attendre les modales, déduplication et isolation après changement de profil', async () => {
  const keys = ['window', 'document', 'localStorage', '__badgeApi'],
    old = new Map(keys.map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)])),
    stored = new Map(),
    listeners = new Map();
  let tree, active;
  const put = (k, v) =>
    Object.defineProperty(globalThis, k, { configurable: true, writable: true, value: v });
  put('window', { addEventListener() {}, removeEventListener() {} });
  put('document', {
    visibilityState: 'visible',
    addEventListener: (k, f) => listeners.set(k, f),
    removeEventListener: (k) => listeners.delete(k),
  });
  put('localStorage', {
    getItem: (k) => stored.get(k) || null,
    setItem: (k, v) => stored.set(k, v),
  });
  const awards = [award, { ...award, id: 'speed' }];
  put('__badgeApi', async () => ({ awards, total: 2 }));
  function Harness(p) {
    active = useBadges(p);
    return active.award
      ? React.createElement(BadgeDialog, {
          award: active.award,
          onClose: active.close,
          onPresented: active.presented,
        })
      : null;
  }
  const props = { enabled: true, owner: 'A:1', day: '2026-10-26' };
  try {
    await act(async () => {
      tree = TestRenderer.create(React.createElement(Harness, { ...props, canPresent: false }));
    });
    assert.equal(tree.toJSON(), null);
    assert.equal(stored.size, 0);
    await act(async () =>
      tree.update(React.createElement(Harness, { ...props, canPresent: true })),
    );
    assert.match(text(tree.toJSON()), /Clap de départ/);
    assert.equal(stored.size, 1);
    await act(async () => active.close());
    assert.match(text(tree.toJSON()), /Le bon tempo/);
    assert.equal(stored.size, 2);
    await act(async () => active.close());
    assert.equal(tree.toJSON(), null);
    await act(async () => listeners.get('visibilitychange')());
    assert.equal(tree.toJSON(), null);
    put('__badgeApi', async () => ({ awards: [], total: 0 }));
    await act(async () => tree.update(React.createElement(Harness, { ...props, owner: 'B:2' })));
    assert.equal(tree.toJSON(), null);
    assert.equal(active.awards.length, 0);
  } finally {
    if (tree) await act(async () => tree.unmount());
    for (const [k, v] of old)
      if (v) Object.defineProperty(globalThis, k, v);
      else delete globalThis[k];
  }
});

test('Collection : mémoriser le défilement pendant un détail, remettre à zéro après une sortie', async () => {
  let tree, focusOptions;
  const scroller = { scrollTop: 0 },
    node = {
      closest: () => scroller,
      querySelector: () => ({
        focus: (options) => {
          focusOptions = options;
        },
      }),
    };
  const render = () =>
    TestRenderer.create(
      React.createElement(BadgeCollection, {
        awards: [award],
        total: 1,
        onClose() {},
        onRetry() {},
      }),
      { createNodeMock: (el) => (el.props.className === 'badge-collection' ? node : null) },
    );
  try {
    await act(async () => {
      tree = render();
    });
    assert.equal(scroller.scrollTop, 0);
    scroller.scrollTop = 640;
    const tile = tree.root.findAll(
      (n) =>
        String(n.props.className || '')
          .split(' ')
          .includes('badge-tile') && !n.props.disabled,
    )[0];
    await act(async () => tile.props.onClick({ currentTarget: { closest: () => scroller } }));
    assert(tree.root.findByType(BadgeDialog));
    scroller.scrollTop = 0;
    await act(async () => tree.root.findByType(BadgeDialog).props.onClose());
    assert.equal(scroller.scrollTop, 640);
    assert.deepEqual(focusOptions, { preventScroll: true });
    await act(async () => tree.unmount());
    scroller.scrollTop = 640;
    await act(async () => {
      tree = render();
    });
    assert.equal(scroller.scrollTop, 0, 'réouverture de la collection = nouvelle visite');
  } finally {
    if (tree) await act(async () => tree.unmount());
  }
});

test('Éditions : chaque semaine occupe sa propre carte et compte dans le rang', async () => {
  let tree;
  const editions = Array.from({ length: 6 }, (_, i) => ({
    ...award,
    id: `weekly-piece:2026-0${i + 1}-05`,
    badgeId: 'weekly-piece',
    edition: `Semaine 0${i + 1} · 2026`,
    variant: i,
    periodStart: `2026-0${i + 1}-05`,
  }));
  try {
    await act(async () => {
      tree = TestRenderer.create(
        React.createElement(BadgeCollection, {
          awards: editions,
          total: 0,
          onClose() {},
          onRetry() {},
        }),
      );
    });
    const tiles = tree.root.findAll((n) =>
      String(n.props.className || '')
        .split(' ')
        .includes('badge-tile'),
    );
    assert.equal(tiles.length, 37);
    assert.equal(tiles.filter((t) => !t.props.disabled).length, 6);
    assert.match(text(tree.toJSON()), /6 médailles gagnées/);
    assert.match(text(tree.toJSON()), /Architecte du service/);
    await act(async () => tiles.find((t) => !t.props.disabled).props.onClick());
    assert.match(text(tree.toJSON()), /Semaine 06 · 2026/);
  } finally {
    if (tree) await act(async () => tree.unmount());
  }
});

test('Podium : cartes or/argent/bronze datées, ex æquo visible et heure locale du magasin', async () => {
  const medal = {
    ...award,
    id: 'podium-1:2026-10-26:tech',
    badgeId: 'podium-1',
    rank: 1,
    tied: true,
    score: 15,
    departmentName: 'Produits Techniques',
    edition: 'Semaine 44 · 2026 · ex æquo',
    timeZone: 'America/Guadeloupe',
    obtainedAt: '2026-10-31T23:00:00Z',
  };
  let tree;
  try {
    await act(async () => {
      tree = TestRenderer.create(
        React.createElement(BadgeCollection, {
          awards: [medal],
          total: 15,
          onClose() {},
          onRetry() {},
        }),
      );
    });
    assert.match(text(tree.toJSON()), /les places sont partagées/);
    assert.match(text(tree.toJSON()), /Produits Techniques/);
    assert.match(text(tree.toJSON()), /ex æquo/);
    const tile = tree.root.findAll((n) => n.props['data-badge-id'] === medal.id)[0];
    await act(async () => tile.props.onClick());
    assert.match(text(tree.toJSON()), /19:00:00/);
    assert.match(text(tree.toJSON()), /1ER EX ÆQUO/);
    assert.match(text(tree.toJSON()), /Place partagée ex æquo/);
  } finally {
    if (tree) await act(async () => tree.unmount());
  }
});

test('Collection épurée : ni panneau de présence ni paragraphe de récompenses, médailles et podium conservés', async () => {
  let tree;
  try {
    await act(async () => {
      tree = TestRenderer.create(
        React.createElement(BadgeCollection, {
          awards: [award],
          total: 1,
          presenceInfo: {
            status: 'needed',
            isWorkday: true,
            storeReady: true,
            progress: [
              { kind: 'week', count: 0, target: 5, eligible: false, label: 'Semaine 53 · 2026' },
            ],
          },
          geoEnabled: true,
          onClose() {},
          onRetry() {},
        }),
      );
    });
    const content = text(tree.toJSON());
    for (const phrase of [
      'Mes présences en magasin',
      'Une ouverture personnelle',
      'Vérifier ma présence',
      'Désactiver',
      'En activant, tu autorises',
      'Une vente, une médaille',
      'jours validés',
    ])
      assert(!content.includes(phrase), phrase);
    assert(content.includes('Le podium du samedi'));
    assert(content.includes('La médaille de l’année'));
    assert(content.includes('Le badge de la semaine'));
    assert.equal(tree.root.findAllByProps({ className: 'badge-presence-panel' }).length, 0);
  } finally {
    if (tree) await act(async () => tree.unmount());
  }
});

test('Familles : badges proches réunis, modèles supprimés masqués sauf souvenirs gagnés', async () => {
  let tree;
  try {
    await act(async () => {
      tree = TestRenderer.create(
        React.createElement(BadgeCollection, {
          awards: [{ ...award, id: 'balanced' }],
          total: 1,
          onClose() {},
          onRetry() {},
        }),
      );
    });
    for (const title of [
      'Les grandes collections de ventes',
      'Les défis de ventes',
      'Les objectifs',
      'La régularité des ventes',
      'Les présences',
      'Le podium du samedi',
      'Médailles souvenirs',
    ])
      assert.equal(
        tree.root.findAll((n) => n.type === 'section' && n.props['aria-label'] === title).length,
        1,
        title,
      );
    const regular = tree.root.find(
      (n) => n.type === 'section' && n.props['aria-label'] === 'La régularité des ventes',
    );
    assert.match(
      text(
        regular.toJSON?.() || {
          children: regular.findAllByType('strong').map((n) => n.children.join('')),
        },
      ),
      /Chaque jour compte/,
    );
    const souvenir = tree.root.find(
      (n) => n.type === 'section' && n.props['aria-label'] === 'Médailles souvenirs',
    );
    assert.equal(souvenir.findAll((n) => n.props['data-badge-id'] === 'balanced').length, 1);
    assert.equal(tree.root.findAll((n) => n.props['data-badge-id'] === 'four-weeks').length, 0);
  } finally {
    if (tree) await act(async () => tree.unmount());
  }
});

test('Éditions récurrentes : dates visibles, chaque édition compte et cadence affichée même après acquisition', async () => {
  let tree;
  try {
    const editions = ['2026-10-26', '2026-10-27'].map((day, i) => ({
      ...award,
      id: 'speed:' + day,
      badgeId: 'speed',
      edition: `${26 + i} octobre 2026`,
      periodStart: day,
      periodEnd: day,
      editionKind: 'day',
    }));
    await act(async () => {
      tree = TestRenderer.create(
        React.createElement(BadgeCollection, {
          awards: editions,
          total: 4,
          onClose() {},
          onRetry() {},
        }),
      );
    });
    assert.match(text(tree.toJSON()), /2 médailles gagnées/);
    for (const date of ['26 octobre 2026', '27 octobre 2026'])
      assert(text(tree.toJSON()).includes(date));
    const tempo = tree.root.findAll(
      (n) => n.type === 'button' && String(n.props['data-badge-id'] || '').startsWith('speed:'),
    );
    assert.equal(tempo.length, 2);
    for (const tile of tempo)
      assert.match(text({ children: tile.children }), /Nouvelle édition chaque jour/);
  } finally {
    if (tree) await act(async () => tree.unmount());
  }
});

test('Partage : le descriptif prénom, magasin, date et motif n’est plus affiché', async () => {
  let tree;
  try {
    await act(async () => {
      tree = TestRenderer.create(React.createElement(BadgeDialog, { award, onClose() {} }));
    });
    assert.doesNotMatch(
      text(tree.toJSON()),
      /Prénom, magasin, date et motif d’obtention inclus dans le visuel/,
    );
    assert.equal(tree.root.findAllByProps({ className: 'badge-share-privacy' }).length, 0);
  } finally {
    if (tree) await act(async () => tree.unmount());
  }
});
