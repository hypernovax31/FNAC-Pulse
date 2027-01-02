import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import React from 'react';
import TestRenderer from 'react-test-renderer';
import { build } from 'esbuild';
const require = createRequire(import.meta.url),
  { act } = TestRenderer;
const bundled = await build({
  entryPoints: ['src/GoalAchievement.jsx'],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  write: false,
  external: ['react', 'lucide-react'],
  plugins: [
    {
      name: 'fake-achievement',
      setup(b) {
        b.onResolve({ filter: /^firebase\/messaging$/ }, () => ({
          path: 'fcm',
          namespace: 'fake',
        }));
        b.onLoad({ filter: /^fcm$/, namespace: 'fake' }, () => ({
          contents:
            'export const getMessaging=()=>({});export const onMessage=(m,fn)=>{globalThis.__goalPushListener=fn;return ()=>{globalThis.__goalPushListener=null;};};',
        }));
        b.onResolve({ filter: /^\.\/api$/ }, () => ({ path: 'api', namespace: 'fake' }));
        b.onResolve({ filter: /^\.\/Admin$/ }, () => ({ path: 'admin', namespace: 'fake' }));
        b.onLoad({ filter: /^api$/, namespace: 'fake' }, () => ({
          contents: 'export const api=(...args)=>globalThis.__achievementApi(...args);',
        }));
        b.onLoad({ filter: /^admin$/, namespace: 'fake' }, () => ({
          contents: `import React from 'react';export function Modal({title,children,onClose}){return React.createElement('section',{'aria-label':title},React.createElement('button',{onClick:onClose},'Fermer'),children);}`,
        }));
      },
    },
  ],
  logLevel: 'silent',
});
const module = { exports: {} };
new Function('module', 'exports', 'require', bundled.outputFiles[0].text)(
  module,
  module.exports,
  require,
);
const { useGoalAchievements, GoalAchievementDialog } = module.exports;
const tick = () => new Promise((r) => setImmediate(r));
const text = (n) =>
  typeof n === 'string' ? n : !n ? '' : Array.isArray(n) ? n.map(text).join('') : text(n.children);
function environment() {
  const keys = [
      'window',
      'document',
      'localStorage',
      '__achievementApi',
      'setTimeout',
      'clearTimeout',
      'navigator',
      'Notification',
      '__goalPushListener',
    ],
    prior = new Map(keys.map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)])),
    saved = new Map(),
    events = new Map(),
    timers = new Map();
  let id = 0;
  const put = (k, v) =>
    Object.defineProperty(globalThis, k, { configurable: true, writable: true, value: v });
  put('window', {
    location: { href: 'https://pulse.test/' },
    addEventListener: (k, v) => events.set(k, v),
    removeEventListener: (k) => events.delete(k),
  });
  put('document', {
    baseURI: 'https://pulse.test/',
    visibilityState: 'visible',
    addEventListener: (k, v) => events.set(k, v),
    removeEventListener: (k) => events.delete(k),
  });
  put('localStorage', { getItem: (k) => saved.get(k) || null, setItem: (k, v) => saved.set(k, v) });
  put('setTimeout', (fn, ms) => {
    const key = ++id;
    timers.set(key, { fn, ms });
    return key;
  });
  put('clearTimeout', (key) => timers.delete(key));
  return {
    saved,
    events,
    timers,
    restore() {
      for (const [k, v] of prior)
        if (v) Object.defineProperty(globalThis, k, v);
        else delete globalThis[k];
    },
  };
}
const event = {
  id: 'event-1',
  storeId: 'store-A',
  date: '2026-11-02',
  departmentId: 'tech',
  sellerId: 1,
  serviceId: 1,
  sellerName: 'Morgan',
  serviceName: 'DMAX',
};
const props = {
  enabled: true,
  storeId: 'store-A',
  sellerId: 2,
  departmentId: 'tech',
  day: event.date,
  owner: 'viewer-2',
};

test('Pop-up réussite : une seule fois par appareil, rattrapage au lancement et fermeture après 5 secondes', async () => {
  const e = environment();
  let tree,
    calls = 0,
    active;
  globalThis.__achievementApi = async () => {
    calls++;
    return { date: event.date, events: [event] };
  };
  function Harness(p) {
    active = useGoalAchievements(p);
    return active.event
      ? React.createElement(GoalAchievementDialog, { event: active.event, onClose: active.close })
      : null;
  }
  try {
    await act(async () => {
      tree = TestRenderer.create(React.createElement(Harness, props));
      await tick();
    });
    assert.match(text(tree.toJSON()), /Morgan a atteint son objectif du jour sur DMAX/);
    assert.equal(calls, 1);
    const timeout = [...e.timers.values()].find((x) => x.ms === 5000);
    assert(timeout);
    await act(async () => {
      timeout.fn();
      await tick();
    });
    assert.equal(tree.toJSON(), null);
    await act(async () => {
      e.events.get('visibilitychange')();
      await tick();
    });
    assert.equal(tree.toJSON(), null);
    await act(async () => tree.unmount());
    await act(async () => {
      tree = TestRenderer.create(React.createElement(Harness, props));
      await tick();
    });
    assert.equal(tree.toJSON(), null, 'ne réapparaît pas à la réouverture');
  } finally {
    if (tree) await act(async () => tree.unmount());
    e.restore();
  }
});
test('Pop-up réussite : attendre la fin du démarrage ou d’une modale, puis respecter le périmètre', async () => {
  const e = environment();
  let tree;
  globalThis.__achievementApi = async () => ({
    date: event.date,
    events: [
      { ...event, id: 'foreign', storeId: 'store-B' },
      { ...event, id: 'foreign-department', departmentId: 'editorial' },
      event,
    ],
  });
  function Harness(p) {
    const state = useGoalAchievements(p);
    return state.event
      ? React.createElement(GoalAchievementDialog, { event: state.event, onClose: state.close })
      : null;
  }
  try {
    await act(async () => {
      tree = TestRenderer.create(React.createElement(Harness, { ...props, canPresent: false }));
      await tick();
    });
    assert.equal(tree.toJSON(), null);
    assert.equal(e.saved.size, 0, 'pas marqué comme vu derrière un autre écran');
    await act(async () => {
      tree.update(React.createElement(Harness, props));
      await tick();
    });
    assert.match(text(tree.toJSON()), /Morgan/);
    assert.equal(e.saved.size, 1);
    await act(async () => {
      tree.update(
        React.createElement(Harness, {
          ...props,
          owner: 'other',
          storeId: 'store-B',
          departmentId: 'editorial',
        }),
      );
      await tick();
    });
    assert.equal(tree.toJSON(), null, 'ne fuit pas dans un autre magasin/département');
  } finally {
    if (tree) await act(async () => tree.unmount());
    e.restore();
  }
});

test('Notifications au premier plan : collègues autorisés seulement, même tag que le push système', async () => {
  const e = environment();
  let tree;
  const shown = [];
  Object.defineProperty(globalThis, 'Notification', {
    configurable: true,
    value: { permission: 'granted' },
  });
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      serviceWorker: {
        ready: Promise.resolve({
          showNotification: async (title, options) => shown.push({ title, options }),
        }),
      },
    },
  });
  globalThis.__achievementApi = async () => ({ date: event.date, events: [] });
  function Harness() {
    useGoalAchievements({ ...props, notificationsEnabled: true });
    return null;
  }
  try {
    await act(async () => {
      tree = TestRenderer.create(React.createElement(Harness));
      await tick();
      await tick();
    });
    assert.equal(typeof globalThis.__goalPushListener, 'function');
    const data = { ...event, kind: 'goal-achievement', saleId: event.id, sellerId: '1' };
    await act(async () => {
      globalThis.__goalPushListener({ data });
      await tick();
    });
    assert.equal(shown.length, 1);
    assert.equal(shown[0].options.tag, 'goal-event-1');
    assert.match(shown[0].options.body, /Morgan a atteint son objectif du jour sur DMAX/);
    for (const changes of [
      { sellerId: '2' },
      { storeId: 'other' },
      { departmentId: 'editorial' },
      { date: '2026-11-01' },
      { kind: 'unknown' },
    ])
      globalThis.__goalPushListener({ data: { ...data, ...changes } });
    await act(async () => {
      await tick();
    });
    assert.equal(shown.length, 1);
  } finally {
    if (tree) await act(async () => tree.unmount());
    e.restore();
  }
});

test('Réussites simultanées : chaque service est présenté, même après une réponse partielle', async () => {
  const e = environment();
  let tree, active;
  const events = [
    event,
    { ...event, id: 'event-2', serviceId: 2, serviceName: 'TRC' },
    { ...event, id: 'event-3', serviceId: 3, serviceName: 'FVD' },
  ];
  let response = events;
  globalThis.__achievementApi = async () => ({ date: event.date, events: response });
  function Harness() {
    active = useGoalAchievements(props);
    return active.event
      ? React.createElement(GoalAchievementDialog, {
          key: active.event.id,
          event: active.event,
          onClose: active.close,
        })
      : null;
  }
  try {
    await act(async () => {
      tree = TestRenderer.create(React.createElement(Harness));
      await tick();
    });
    assert.match(text(tree.toJSON()), /DMAX/);
    response = [events[0]];
    await act(async () => {
      e.events.get('visibilitychange')();
      await tick();
    });
    await act(async () => {
      active.close();
      await tick();
    });
    assert.match(text(tree.toJSON()), /TRC/);
    await act(async () => {
      [...e.timers.values()]
        .filter((t) => t.ms === 5000)
        .at(-1)
        .fn();
      await tick();
    });
    assert.match(text(tree.toJSON()), /FVD/);
    await act(async () => {
      active.close();
      await tick();
    });
    assert.equal(tree.toJSON(), null);
    assert.equal(e.saved.size, 3);
  } finally {
    if (tree) await act(async () => tree.unmount());
    e.restore();
  }
});

test('Premier plan : une notification par vente groupée et par objectif de service', async () => {
  const e = environment();
  let tree;
  const shown = [];
  Object.defineProperty(globalThis, 'Notification', {
    configurable: true,
    value: { permission: 'granted' },
  });
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      serviceWorker: {
        ready: Promise.resolve({
          showNotification: async (title, options) => shown.push({ title, options }),
        }),
      },
    },
  });
  globalThis.__achievementApi = async () => ({ date: event.date, events: [] });
  function Harness() {
    useGoalAchievements({ ...props, notificationsEnabled: true });
    return null;
  }
  try {
    await act(async () => {
      tree = TestRenderer.create(React.createElement(Harness));
      await tick();
      await tick();
    });
    for (const kind of ['sale', 'goal-achievement'])
      for (let serviceId = 1; serviceId <= 3; serviceId++) {
        await act(async () => {
          globalThis.__goalPushListener({
            data: { ...event, kind, serviceId, saleId: kind + '-' + serviceId, count: '2' },
          });
          await tick();
        });
      }
    assert.equal(shown.length, 6);
    assert.equal(new Set(shown.map((x) => x.options.tag)).size, 6);
    assert.match(shown[0].options.body, /2 DMAX faits/);
  } finally {
    if (tree) await act(async () => tree.unmount());
    e.restore();
  }
});
