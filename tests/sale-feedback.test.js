import { test } from 'node:test';
import assert from 'node:assert/strict';
import { saleTapFeedback } from '../src/sale-feedback.js';
import { orderServices } from '../src/catalog.js';
test('Ordre par défaut global et ordre personnalisé conservé', () => {
  const names = [
    'Autre service',
    'Reprise',
    'Free',
    'TRC',
    'Garantie',
    'ASSU PEM',
    'DMAX',
    'ASSU Multi',
    'FVD',
    'Carte FNAC +',
    'Canal +',
    'ASSU Téléph',
  ];
  const services = names.map((name, id) => ({ id: id + 1, name }));
  const expected = [
    'DMAX',
    'FVD',
    'ASSU Téléph',
    'ASSU Multi',
    'ASSU PEM',
    'Garantie',
    'Carte FNAC +',
    'TRC',
    'Canal +',
    'Reprise',
    'Free',
    'Autre service',
  ];
  assert.deepEqual(
    orderServices(services, {}, 'A').map((s) => s.name),
    expected,
  );
  assert.deepEqual(
    orderServices(services, {}, 'B').map((s) => s.name),
    expected,
  );
  assert.equal(orderServices(services, { A: [1, 2] }, 'A')[0].name, 'Autre service');
  assert.equal(services[0].name, 'Autre service');
});
test('Clic sonore synthétique, vibration, son coupé et API absentes', async () => {
  const keys = ['navigator', 'AudioContext'],
    old = new Map(keys.map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
  const vibration = [],
    sounds = [];
  try {
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: { vibrate: (n) => vibration.push(n) },
    });
    class Audio {
      state = 'running';
      currentTime = 0;
      destination = {};
      createOscillator() {
        return {
          frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
          connect() {},
          disconnect() {},
          start() {
            sounds.push('start');
          },
          stop() {},
        };
      }
      createGain() {
        return {
          gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
          connect() {},
          disconnect() {},
        };
      }
    }
    Object.defineProperty(globalThis, 'AudioContext', { configurable: true, value: Audio });
    saleTapFeedback({ sound: true });
    assert.deepEqual(vibration, [8]);
    assert.equal(sounds.length, 1);
    saleTapFeedback({ sound: false });
    assert.equal(sounds.length, 1);
    assert.equal(vibration.length, 2);
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {} });
    assert.doesNotThrow(() => saleTapFeedback({ sound: false }));
  } finally {
    for (const [k, v] of old)
      if (v) Object.defineProperty(globalThis, k, v);
      else delete globalThis[k];
  }
});
