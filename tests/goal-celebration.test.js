import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  springFrames,
  animateGoalSpring,
  reducedCelebrationMotion,
} from '../src/goal-celebration.js';
test('Ressort physique : départ réduit, dépassement, stabilisation et nettoyage', () => {
  const frames = springFrames();
  assert.equal(frames.length, 49);
  assert.match(frames[0].transform, /scale\(0.84000\)/);
  assert(frames.some((frame) => Number(frame.transform.match(/scale\(([^)]+)/)[1]) > 1));
  assert.equal(frames.at(-1).transform, 'translateY(0px) scale(1)');
  let stopped = false;
  const stop = animateGoalSpring({
    animate: (actual, options) => {
      assert.deepEqual(actual, frames);
      assert.equal(options.duration, 800);
      return {
        cancel() {
          stopped = true;
        },
      };
    },
  });
  stop();
  assert(stopped);
});
test('Accessibilité : aucune animation en mouvement réduit', () => {
  const old = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia');
  Object.defineProperty(globalThis, 'matchMedia', {
    configurable: true,
    value: () => ({ matches: true }),
  });
  try {
    assert(reducedCelebrationMotion());
    animateGoalSpring({
      animate() {
        throw Error('interdit');
      },
    })();
  } finally {
    if (old) Object.defineProperty(globalThis, 'matchMedia', old);
    else delete globalThis.matchMedia;
  }
});
