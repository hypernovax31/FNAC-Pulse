import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const result = await build({
  entryPoints: ['src/badge-share.js'],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  write: false,
  plugins: [
    {
      name: 'renderer-test',
      setup(b) {
        b.onResolve({ filter: /^\.\/medal-renderer\.js$/ }, () => ({
          path: 'renderer',
          namespace: 'fake',
        }));
        b.onLoad({ filter: /.*/, namespace: 'fake' }, () => ({
          contents:
            'export const createMedalRenderer=(...args)=>globalThis.__shareRenderer?.(...args)||null;',
        }));
      },
    },
  ],
  logLevel: 'silent',
});
const mod = { exports: {} };
new Function('module', 'exports', 'require', result.outputFiles[0].text)(mod, mod.exports, require);
const { badgeShareFile, badgeShareErrorMessage } = mod.exports;
const badge = {
    id: 'first',
    name: 'Clap de départ',
    metal: 'gold',
    icon: 'clap',
    rule: 'Confirme ta première vente de service.',
  },
  award = {
    id: 'first',
    obtainedAt: '2026-10-26T12:00:00Z',
    sellerName: 'Test',
    storeName: 'Fnac',
  };
async function withCanvas(options, work) {
  const keys = ['document', 'Path2D', '__shareRenderer'],
    prior = new Map(keys.map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)])),
    canvases = [],
    calls = [];
  let mainIndex = 0;
  const ctx = new Proxy(
    {
      measureText: (t) => ({ width: String(t).length * 10 }),
      createLinearGradient: () => ({ addColorStop() {} }),
      drawImage() {
        calls.push('drawImage');
        if (options.drawFails) throw Error('WebGL export failed');
      },
      stroke() {
        calls.push('stroke');
      },
    },
    { get: (o, k) => (k in o ? o[k] : () => {}) },
  );
  Object.defineProperty(globalThis, 'Path2D', { configurable: true, value: class {} });
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      createElement() {
        const index = mainIndex++,
          canvas = {
            width: 0,
            height: 0,
            getContext() {
              return options.contextFails === index ? null : ctx;
            },
            toBlob(callback, type) {
              calls.push(['blob', canvas.width, canvas.height, type]);
              callback(
                options.exportFails === true || options.exportFails === index
                  ? null
                  : new Blob(['PNG'], { type: 'image/png' }),
              );
            },
          };
        canvases.push(canvas);
        return canvas;
      },
    },
  });
  Object.defineProperty(globalThis, '__shareRenderer', {
    configurable: true,
    value: options.renderer,
  });
  try {
    return await work({ canvases, calls });
  } finally {
    for (const k of keys) {
      const p = prior.get(k);
      if (p) Object.defineProperty(globalThis, k, p);
      else delete globalThis[k];
    }
  }
}
test('Partage chargé avec l’application : plus de module différé périmé après déploiement', () => {
  const source = fs.readFileSync('src/Badges.jsx', 'utf8');
  assert(!source.includes("import('./badge-share.js')"));
  assert.match(
    source,
    /import\s*\{\s*badgeShareFile,\s*shareBadgeFile,\s*badgeShareErrorMessage,?\s*\}\s*from '\.\/badge-share\.js'/,
  );
});
test('Création PNG sans WebGL et libération explicite du canevas', async () =>
  withCanvas({}, async ({ canvases }) => {
    const file = await badgeShareFile(badge, award);
    assert.equal(file.type, 'image/png');
    assert.equal(file.name, 'fnac-pulse-first.png');
    assert(file.size > 0);
    assert(canvases.every((c) => c.width === 0 && c.height === 0));
  }));
test('Échec export PNG : nouvel essai 900×1200 sans WebGL', async () =>
  withCanvas({ exportFails: 0 }, async ({ calls, canvases }) => {
    const file = await badgeShareFile(badge, award);
    assert(file.size > 0);
    assert.deepEqual(calls.filter(Array.isArray), [
      ['blob', 1200, 1600, 'image/png'],
      ['blob', 900, 1200, 'image/png'],
    ]);
    assert(canvases.every((c) => c.width === 0 && c.height === 0));
  }));
test('Allocation refusée : nouvel essai allégé et message distinct si les deux PNG échouent', async () => {
  await withCanvas({ contextFails: 0 }, async () =>
    assert((await badgeShareFile(badge, award)).size > 0),
  );
  await withCanvas({ exportFails: true }, async ({ canvases }) => {
    await assert.rejects(
      () => badgeShareFile(badge, award),
      (e) => e.code === 'png-unavailable',
    );
    assert(canvases.every((c) => c.width === 0 && c.height === 0));
  });
  assert.match(badgeShareErrorMessage({ code: 'canvas-unavailable' }), /mémoire/);
  assert.match(badgeShareErrorMessage({ code: 'png-unavailable' }), /PNG/);
});
test('Échecs du rendu, de la copie WebGL ou du nettoyage : médaille 2D partageable malgré tout', async () => {
  for (const options of [
    {
      renderer: () => {
        throw Error('WebGL disabled');
      },
    },
    {
      renderer: () => ({
        draw() {
          throw Error('Draw failed');
        },
        dispose() {},
      }),
    },
    { renderer: () => ({ draw() {}, dispose() {} }), drawFails: true },
    {
      renderer: () => ({
        draw() {},
        dispose() {
          throw Error('Dispose failed');
        },
      }),
    },
  ])
    await withCanvas(options, async ({ canvases }) => {
      assert((await badgeShareFile(badge, award)).size > 0);
      assert(canvases.every((c) => c.width === 0 && c.height === 0));
    });
});
