import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compactCssForAssertions } from './helpers/css-source.js';

test('Assertions CSS : indépendantes du formatage, sans masquer une déclaration différente', () => {
  const compact = '.panel{display:grid;gap:8px;}';
  const formatted = '.panel {\n  display: grid;\n  gap: 8px;\n}\n';
  assert.equal(compactCssForAssertions(compact), compactCssForAssertions(formatted));
  assert.notEqual(
    compactCssForAssertions(compact),
    compactCssForAssertions('.panel { display: flex; gap: 8px; }'),
  );
});

test('Assertions CSS : chaînes et sélecteurs descendants conservés', () => {
  const source = `.parent .child { content: 'a,  b'; grid-template-columns: repeat(2, minmax(0, 1fr)); }`;
  const normalized = compactCssForAssertions(source);
  assert(normalized.includes('.parent .child'));
  assert(normalized.includes("content:'a,  b'"));
  assert(normalized.includes('repeat(2,minmax(0,1fr))'));
});
