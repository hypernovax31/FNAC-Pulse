import { test } from 'node:test';
import assert from 'node:assert/strict';
import { saleMessage } from '../src/sale-message.js';

test('Notification de vente : service, prénom et clin d’œil', () => {
  assert.equal(saleMessage('DMax', 'Morgan'), '1 DMax fait par Morgan 👍');
  assert.equal(saleMessage('Assu Téléph', 'Élodie Dupont'), '1 Assu Téléph fait par Élodie 👍');
  assert.equal(
    saleMessage('  FNAC   +  ', ' Jean-Pierre  Martin '),
    '1 FNAC + fait par Jean-Pierre 👍',
  );
  assert.equal(saleMessage('un service', 'Un vendeur'), '1 service fait par un vendeur 👍');
  assert.equal(saleMessage(null, undefined), '1 service fait par un vendeur 👍');
});

test('Notification groupée : quantité exacte, accord et gestes', () => {
  assert.equal(saleMessage('TRC', 'Florent Dupont', 2), '2 TRC faits par Florent ✌️');
  assert.equal(saleMessage('TRC', 'Florent', 3), '3 TRC faits par Florent ✌️☝️');
  assert.equal(saleMessage('TRC', 'Florent', 4), '4 TRC faits par Florent ✌️✌️');
  assert.equal(saleMessage('TRC', 'Florent', 5), '5 TRC faits par Florent 🖐️');
  assert.equal(saleMessage('TRC', 'Florent', 10), '10 TRC faits par Florent 🖐️🖐️');
  assert.equal(saleMessage('TRC', 'Florent', 1234), '1234 TRC faits par Florent 🙌');
  assert.equal(saleMessage('TRC', 'Florent', 0), '1 TRC fait par Florent 👍');
});
