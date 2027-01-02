import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPair, exportPKCS8, jwtVerify } from 'jose';
import {
  makeCustomToken,
  googleAccessToken,
  verifyIdToken,
  pinMac,
  verifyPin,
} from '../worker/firebase.js';
import { sendFcm } from '../worker/index.js';

test('Firebase : signature des jetons, OAuth, PIN et requête FCM', async () => {
  const { privateKey, publicKey } = await generateKeyPair('RS256', { extractable: true });
  const account = {
    project_id: 'demo-pulse-crypto',
    client_email: 'test-service@example.test',
    private_key: await exportPKCS8(privateKey),
  };
  const env = {
    FIREBASE_PROJECT_ID: account.project_id,
    GOOGLE_SERVICE_ACCOUNT: JSON.stringify(account),
    PIN_PEPPER: Buffer.alloc(32, 19).toString('base64url'),
    APP_URL: 'https://example.test/FNAC-Pulse/',
  };
  const claims = {
    role: 'seller',
    storeId: 'demo-store',
    sellerId: 1,
    sellerKey: 's1',
    accessVersion: 'version-a',
  };
  const custom = await makeCustomToken(env, 'seller-123', claims);
  const payload = (
    await jwtVerify(custom, publicKey, {
      issuer: account.client_email,
      subject: account.client_email,
      audience:
        'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',
      algorithms: ['RS256'],
    })
  ).payload;
  assert.equal(payload.uid, 'seller-123');
  assert.deepEqual(payload.claims, claims);
  await assert.rejects(verifyIdToken(env, 'not-a-valid-jwt'));
  const mac = await pinMac(env, 'seller-123', 'proof');
  assert(await verifyPin(env, 'seller-123', 'proof', mac));
  assert.equal(await verifyPin(env, 'seller-123', 'other-proof', mac), false);

  const original = globalThis.fetch;
  let oauthCalls = 0,
    fcmCalls = 0,
    failFcm = false;
  globalThis.fetch = async (url, options) => {
    if (String(url) === 'https://oauth2.googleapis.com/token') {
      oauthCalls++;
      const parameters = options.body;
      assert.equal(parameters.get('grant_type'), 'urn:ietf:params:oauth:grant-type:jwt-bearer');
      const assertion = parameters.get('assertion');
      const signed = (
        await jwtVerify(assertion, publicKey, {
          issuer: account.client_email,
          subject: account.client_email,
          audience: 'https://oauth2.googleapis.com/token',
        })
      ).payload;
      assert.equal(signed.scope, 'https://www.googleapis.com/auth/cloud-platform');
      return Response.json({ access_token: 'fake-access-token', expires_in: 3600 });
    }
    assert.equal(
      String(url),
      'https://fcm.googleapis.com/v1/projects/demo-pulse-crypto/messages:send',
    );
    assert.equal(options.headers.Authorization, 'Bearer fake-access-token');
    const body = JSON.parse(options.body);
    assert.equal(body.message.token, 'fake-fcm-registration-token');
    if (body.message.data.kind === 'goal-achievement') {
      assert.equal(
        body.message.notification.body,
        '🎉 Morgan a atteint son objectif du jour sur DMax ! 🎯',
      );
      assert.equal(body.message.notification.title, 'Objectif atteint !');
      assert.equal(body.message.webpush.notification.tag, 'goal-fake-goal');
      assert.equal(body.message.data.sellerId, '1');
    } else {
      assert.equal(body.message.notification.title, 'Ventes pour l’équipe !');
      assert.equal(
        body.message.notification.body,
        body.message.data.saleId === 'fake-group'
          ? '3 DMax faits par Morgan ✌️☝️'
          : '1 DMax fait par Morgan 👍',
      );
      assert(!JSON.stringify(body).includes('from Fnac Pulse'));
    }
    assert.equal(
      body.message.webpush.notification.icon,
      'https://example.test/FNAC-Pulse/icons/icon-192-v3.png',
    );
    assert.deepEqual(body.message.webpush.notification.vibrate, [70, 70, 70, 70, 70]);
    assert.equal(body.message.webpush.notification.silent, undefined); // ne neutralise pas les réglages système
    assert.equal(body.message.webpush.fcm_options.link, 'https://example.test/FNAC-Pulse/');
    assert.equal(body.message.webpush.headers.TTL, '3600');
    fcmCalls++;
    return failFcm
      ? Response.json({ error: { details: [{ errorCode: 'UNREGISTERED' }] } }, { status: 404 })
      : Response.json({ name: 'mock-delivery' });
  };
  try {
    assert.equal(await googleAccessToken(env), 'fake-access-token');
    assert.equal(await googleAccessToken(env), 'fake-access-token');
    const sale = {
      sellerName: 'Morgan Dupont',
      serviceName: 'DMax',
      saleId: 'fake-sale',
      storeId: 'demo-store',
    };
    await sendFcm(env, 'fake-fcm-registration-token', sale);
    await sendFcm(env, 'fake-fcm-registration-token', {
      ...sale,
      kind: 'goal-achievement',
      saleId: 'fake-goal',
      sellerId: 1,
      departmentId: 'tech',
      date: '2026-11-02',
    });
    await sendFcm(env, 'fake-fcm-registration-token', { ...sale, saleId: 'fake-group', count: 3 });
    failFcm = true;
    await assert.rejects(
      sendFcm(env, 'fake-fcm-registration-token', sale),
      (e) => e.unregistered === true && e.status === 404 && e.fcmCode === 'UNREGISTERED',
    );
    assert.equal(oauthCalls, 1);
    assert.equal(fcmCalls, 4);
  } finally {
    globalThis.fetch = original;
  }
});

test('Firestore BatchGet : lots, documents absents et résultats dans le désordre', async () => {
  const { FirestoreRest } = await import('../worker/firebase.js');
  const db = new FirestoreRest({ FIREBASE_PROJECT_ID: 'demo-fnac' }, { token: async () => 'test' }),
    calls = [];
  db.request = async (path, options) => {
    assert.equal(path, ':batchGet');
    assert.equal(options.method, 'POST');
    const names = options.body.documents;
    calls.push(names.length);
    return [...names].reverse().map((name) =>
      name.endsWith('/s103')
        ? { missing: name }
        : {
            found: {
              name,
              fields: { value: { integerValue: name.split('/s').at(-1) } },
              updateTime: 'version',
            },
          },
    );
  };
  const paths = Array.from({ length: 203 }, (_, i) => `pulseGoals/s${i}`),
    rows = await db.getMany(paths);
  assert.deepEqual(calls, [100, 100, 3]);
  assert.equal(rows.length, 203);
  assert.equal(rows[0].data.value, 0);
  assert.equal(rows[102].data.value, 102);
  assert.equal(rows[103], null);
  assert.equal(rows[202].data.value, 202);
  assert.deepEqual(await db.getMany([]), []);
  assert.deepEqual(calls, [100, 100, 3]);
});

test('Firestore : pagination par nom avec curseur et filtre de magasin', async () => {
  const { FirestoreRest } = await import('../worker/firebase.js');
  const db = new FirestoreRest({ FIREBASE_PROJECT_ID: 'demo-fnac' }, { token: async () => 'test' }),
    calls = [];
  db.request = async (path, options) => {
    calls.push({ path, options });
    return [
      {
        document: {
          name: `${db.name('pulseOutbox')}\/next-id`,
          fields: { status: { stringValue: 'pending' } },
          updateTime: 'v1',
        },
      },
    ];
  };
  const rows = await db.page('pulseOutbox', {
    field: 'storeId',
    value: 'magasin-test',
    limit: 20,
    after: 'old-id',
  });
  assert.equal(rows[0].id, 'next-id');
  assert.equal(calls[0].path, ':runQuery');
  const query = calls[0].options.body.structuredQuery;
  assert.equal(query.limit, 20);
  assert.equal(query.where.fieldFilter.value.stringValue, 'magasin-test');
  assert.equal(query.orderBy[0].field.fieldPath, '__name__');
  assert.equal(query.startAt.before, false);
  assert.equal(query.startAt.values[0].referenceValue, db.name('pulseOutbox/old-id'));
});

test('Firebase : lecture du compte avec le seul jeton personnel, réponse filtrée et échec fermé', async () => {
  const { lookupFirebaseAccount } = await import('../worker/firebase.js');
  const old = globalThis.fetch,
    requests = [],
    env = { FIREBASE_PROJECT_ID: 'fnac-pulse', APP_URL: 'https://example.test/FNAC-Pulse/' };
  let answer = {
    users: [
      {
        localId: 'fake-uid',
        email: 'fake@example.test',
        createdAt: '1793000000000',
        passwordUpdatedAt: 1793000000000,
        passwordHash: 'never-return',
        disabled: false,
      },
    ],
  };
  globalThis.fetch = async (url, options) => {
    requests.push({ url: String(url), options });
    return Response.json(answer);
  };
  try {
    const result = await lookupFirebaseAccount(env, 'fake-id-token');
    assert.deepEqual(result, {
      localId: 'fake-uid',
      email: 'fake@example.test',
      disabled: false,
      createdAt: 1793000000000,
      passwordUpdatedAt: 1793000000000,
    });
    assert(!JSON.stringify(result).includes('never-return'));
    const request = requests[0];
    assert.match(
      request.url,
      /^https:\/\/identitytoolkit\.googleapis\.com\/v1\/accounts:lookup\?key=/,
    );
    assert.deepEqual(JSON.parse(request.options.body), { idToken: 'fake-id-token' });
    assert.equal(request.options.headers.referer, env.APP_URL);
    // « error » n'est pas implémenté dans Cloudflare Workers ; « manual »
    // conserve le refus des redirections sans exposer le jeton à leur cible.
    assert.equal(request.options.redirect, 'manual');
    assert.equal(request.options.cache, 'no-store');
    await assert.rejects(
      lookupFirebaseAccount({ ...env, FIREBASE_PROJECT_ID: 'autre-projet' }, 'fake-id-token'),
    );
    answer = { users: [] };
    await assert.rejects(lookupFirebaseAccount(env, 'fake-id-token'));
    answer = { users: [{}, {}] };
    await assert.rejects(lookupFirebaseAccount(env, 'fake-id-token'));
    globalThis.fetch = async () =>
      Response.json({ error: { message: 'private' } }, { status: 403 });
    await assert.rejects(
      lookupFirebaseAccount(env, 'fake-id-token'),
      (e) => !e.message.includes('private'),
    );
    for (const status of [301, 302, 303, 304, 307, 308]) {
      let calls = 0;
      globalThis.fetch = async (_url, options) => {
        calls++;
        assert.equal(options.redirect, 'manual');
        return new Response(null, {
          status,
          headers: { location: 'https://redirect-target.invalid/' },
        });
      };
      await assert.rejects(
        lookupFirebaseAccount(env, 'fake-id-token'),
        (e) => !e.message.includes('fake-id-token'),
      );
      assert.equal(calls, 1, 'Une redirection ne doit jamais être suivie.');
    }
    globalThis.fetch = async () => ({ ok: true, redirected: true, json: async () => answer });
    await assert.rejects(lookupFirebaseAccount(env, 'fake-id-token'));
  } finally {
    globalThis.fetch = old;
  }
});
