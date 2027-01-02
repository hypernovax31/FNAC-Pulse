import { test } from 'node:test';
import assert from 'node:assert/strict';
import { storeTimeZone, localInstant, latestPodiumWeek, podiumWinners } from '../src/podium.js';
import { medalDate } from '../src/medal-art.js';
import { badgeForAward } from '../src/badges.js';
import { enqueuePodium, processPodium, schedulePodiums } from '../worker/podium.js';
const store = 'test-store',
  week = latestPodiumWeek(Date.parse('2026-10-31T18:00:10Z'), 'Europe/Paris'),
  startedAt = Date.parse('2026-10-26T00:00:00Z');
const catalog = {
  stores: [{ id: store, name: 'Fnac Test' }],
  sellers: Array.from({ length: 6 }, (_, i) => ({
    id: i + 1,
    name: `Vendeur${i + 1} Test`,
    storeId: store,
    departmentId: i === 5 ? 'cash' : 'tech',
    active: true,
  })),
  departmentsByStore: {
    [store]: [
      { id: 'tech', name: 'Tech', active: true },
      { id: 'cash', name: 'Caisse', active: true },
    ],
  },
};
const sales = (counts) =>
  counts.flatMap((count, index) =>
    Array.from({ length: count }, (_, n) => ({
      id: `sale-${index}-${n}`,
      storeId: store,
      sellerId: index + 1,
      serviceId: 1,
      departmentId: index === 5 ? 'cash' : 'tech',
      source: 'sale',
      businessDate: '2026-10-28',
      createdAt: new Date(Date.parse('2026-10-28T10:00:00Z') + n * 10000).toISOString(),
    })),
  );
test('Heure locale : métropole hiver/été, Réunion, Guadeloupe et autres territoires', () => {
  assert.equal(storeTimeZone({ name: 'Fnac Guadeloupe' }), 'America/Guadeloupe');
  assert.equal(storeTimeZone({ name: 'Fnac La Réunion' }), 'Indian/Reunion');
  assert.equal(storeTimeZone({ name: 'Fnac Bordeaux' }), 'Europe/Paris');
  assert.equal(
    new Date(localInstant('2026-07-04', 19, 'Europe/Paris')).toISOString(),
    '2026-07-04T17:00:00.000Z',
  );
  assert.equal(
    new Date(localInstant('2026-10-31', 19, 'Europe/Paris')).toISOString(),
    '2026-10-31T18:00:00.000Z',
  );
  assert.equal(
    new Date(localInstant('2026-10-31', 19, 'Indian/Reunion')).toISOString(),
    '2026-10-31T15:00:00.000Z',
  );
  assert.equal(
    new Date(localInstant('2026-10-31', 19, 'America/Guadeloupe')).toISOString(),
    '2026-10-31T23:00:00.000Z',
  );
  assert.equal(
    latestPodiumWeek(Date.parse('2026-10-31T17:59:59Z'), 'Europe/Paris').end,
    '2026-10-24',
  );
  assert.equal(week.start, '2026-10-26');
  assert.equal(week.end, '2026-10-31');
});
test('Or, argent, bronze par département : tous les services comptent, aucun rang à zéro', () => {
  const result = podiumWinners(catalog, store, sales([10, 8, 5, 3, 0, 2]), { week, startedAt });
  assert.deepEqual(
    result.filter((x) => x.award.departmentId === 'tech').map((x) => [x.sellerId, x.award.rank]),
    [
      [1, 1],
      [2, 2],
      [3, 3],
    ],
  );
  assert.equal(result.find((x) => x.sellerId === 6).award.rank, 1);
  assert(!result.some((x) => x.sellerId === 5));
});
test('Ex æquo : place partagée et rang sauté, gravure et métal corrects', () => {
  const result = podiumWinners(catalog, store, sales([10, 10, 5, 0, 0, 0]), { week, startedAt });
  assert.deepEqual(
    result.map((x) => x.award.rank),
    [1, 1, 3],
  );
  assert(result.slice(0, 2).every((x) => x.award.tied && x.award.edition.includes('ex æquo')));
  const badge = badgeForAward(result[0].award);
  assert.equal(badge.metal, 'gold');
  assert.match(badge.short, /1ER EX ÆQUO/);
  assert.equal(badge.podium, true);
  const silver = podiumWinners(catalog, store, sales([10, 8, 8, 2, 0, 0]), { week, startedAt });
  assert.deepEqual(
    silver.map((x) => x.award.rank),
    [1, 2, 2],
  );
});
test('Classement borné aux instants lundi 00h à samedi 19h exclus, sans annulation ni correction', () => {
  const base = sales([1, 0, 0, 0, 0, 0]),
    at = (t) => ({ ...base[0], id: String(t), createdAt: new Date(t).toISOString() });
  const rows = [
    ...base,
    at(week.from - 1),
    at(week.cutoff),
    { ...at(week.from + 10000), deletedAt: 'cancelled' },
    { ...at(week.from + 20000), source: 'admin' },
    { ...at(week.from + 30000), sellerId: 50 },
    { ...at(week.from + 40000), storeId: 'other' },
  ];
  const result = podiumWinners(catalog, store, rows, { week, startedAt });
  assert.equal(result[0].award.score, 1);
  assert.deepEqual(podiumWinners(catalog, store, base, { week, startedAt, generation: 'new' }), []);
  assert.deepEqual(podiumWinners(catalog, store, base, { week, startedAt: week.cutoff }), []);
});
test('Gravure : date locale du magasin plutôt que date et heure Paris', () => {
  assert.equal(
    medalDate({ obtainedAt: '2026-10-31T23:00:00Z', timeZone: 'America/Guadeloupe' }).time,
    '19:00:00',
  );
  assert.equal(
    medalDate({ obtainedAt: '2026-10-31T15:00:00Z', timeZone: 'Indian/Reunion' }).time,
    '19:00:00',
  );
});
class Db {
  docs = new Map();
  n = 0;
  readPages = 0;
  async get(path) {
    return structuredClone(this.docs.get(path) || null);
  }
  async getMany(paths) {
    return Promise.all(paths.map((p) => this.get(p)));
  }
  write(path, data, currentDocument) {
    return { path, data: structuredClone(data), currentDocument };
  }
  verify(path, currentDocument) {
    return { path, currentDocument, verify: true };
  }
  async commit(writes) {
    for (const w of writes) {
      const old = this.docs.get(w.path),
        pre = w.currentDocument;
      if ((pre?.exists === false && old) || (pre?.updateTime && pre.updateTime !== old?.updateTime))
        throw Object.assign(Error('conflict'), { status: 409 });
    }
    for (const w of writes)
      if (!w.verify)
        this.docs.set(w.path, {
          id: w.path.split('/').at(-1),
          data: structuredClone(w.data),
          updateTime: String(++this.n),
        });
  }
  async salesPeriodPage(path, { start, end, limit = 500, afterId = '' }) {
    this.readPages++;
    return [...this.docs]
      .filter(([key]) => key.startsWith(path + '/'))
      .map(([, v]) => structuredClone(v))
      .filter(
        (d) =>
          d.data.businessDate >= start &&
          d.data.businessDate <= end &&
          (!afterId || d.id < afterId),
      )
      .sort((a, b) => b.id.localeCompare(a.id))
      .slice(0, limit);
  }
}
async function setup() {
  const db = new Db(),
    messages = [],
    env = {
      PULSE_QUEUE: {
        async sendBatch(items) {
          messages.push(...items);
        },
      },
    };
  await db.commit([
    db.write('pulse/catalog', catalog),
    db.write('pulseBadgeConfig/podium-v1', { startedAt }),
  ]);
  for (const s of sales([10, 8, 5, 0, 0, 0]))
    await db.commit([db.write(`pulseStores/${store}/sales/${s.id}`, s)]);
  return { db, messages, env };
}
const ownerUid = async (storeId, sellerId) => `${storeId}-${sellerId}`;
test('Remise autonome en file, délai Annuler, idempotence et collection privée de chaque gagnant', async () => {
  const { db, env, messages } = await setup();
  await enqueuePodium(db, env, catalog, store, week.cutoff);
  assert.equal(messages.length, 1);
  assert.equal(messages[0].delaySeconds, 6);
  const jobId = messages[0].body.jobId;
  assert((await processPodium(db, jobId, { now: week.cutoff, ownerUid })).wait > 0);
  const outcome = await processPodium(db, jobId, { now: week.cutoff + 7000, ownerUid });
  assert.equal(outcome.done, true);
  for (const [id, rank] of [
    [1, 1],
    [2, 2],
    [3, 3],
  ]) {
    const doc = await db.get(`pulsePodiumCollections/${store}-${id}`),
      values = Object.values(doc.data.awards);
    assert.equal(values.length, 1);
    assert.equal(values[0].rank, rank);
    assert.equal(values[0].sellerId, undefined);
    assert.equal(doc.data.sellerId, id);
  }
  assert.equal(await db.get(`pulsePodiumCollections/${store}-4`), null);
  const reads = db.readPages;
  await processPodium(db, jobId, { now: week.cutoff + 9000, ownerUid });
  assert.equal(db.readPages, reads);
  await enqueuePodium(db, env, catalog, store, week.cutoff + 9000);
  assert.equal(messages.length, 1);
});
test('Classement figé : une correction après remise ne retire ni ne double les médailles', async () => {
  const { db, env, messages } = await setup();
  await enqueuePodium(db, env, catalog, store, week.cutoff + 7000);
  const jobId = messages[0].body.jobId;
  await processPodium(db, jobId, { now: week.cutoff + 7000, ownerUid });
  const before = await db.get(`pulsePodiumCollections/${store}-1`);
  for (const [path, doc] of db.docs)
    if (path.includes('/sales/'))
      await db.commit([db.write(path, { ...doc.data, deletedAt: 'removed' })]);
  await processPodium(db, jobId, { now: week.cutoff + 20000, ownerUid });
  assert.deepEqual(await db.get(`pulsePodiumCollections/${store}-1`), before);
});
test('Crons locaux : ne pas remettre le podium outre-mer à 19 h Paris', async () => {
  const { db, env, messages } = await setup(),
    regional = { ...catalog, stores: [{ id: store, name: 'Fnac Guadeloupe' }] };
  await schedulePodiums(db, env, regional, week.cutoff);
  assert.equal(messages.length, 0);
  await schedulePodiums(db, env, regional, Date.parse('2026-10-31T23:00:00Z'));
  assert.equal(messages.length, 1);
});
test('Aucune attribution avant le lancement du podium', async () => {
  const { db, env, messages } = await setup();
  await db.commit([db.write('pulseBadgeConfig/podium-v1', { startedAt: week.cutoff + 1 })]);
  await enqueuePodium(db, env, catalog, store, week.cutoff + 7000);
  assert.equal(messages.length, 0);
});

test('Nombreux ex æquo : livraison par lots, reprise et absence de doublons', async () => {
  const { db, env, messages } = await setup(),
    many = {
      ...catalog,
      sellers: Array.from({ length: 95 }, (_, i) => ({
        id: i + 1,
        name: `Vendeur ${i + 1}`,
        storeId: store,
        active: true,
        departmentId: 'tech',
      })),
    };
  for (const [key] of db.docs) if (key.includes('/sales/')) db.docs.delete(key);
  await db.commit([db.write('pulse/catalog', many)]);
  for (const person of many.sellers) {
    const s = { ...sales([1])[0], id: `tie-${person.id}`, sellerId: person.id };
    await db.commit([db.write(`pulseStores/${store}/sales/${s.id}`, s)]);
  }
  await enqueuePodium(db, env, many, store, week.cutoff + 7000);
  const jobId = messages[0].body.jobId;
  assert.equal((await processPodium(db, jobId, { now: week.cutoff + 7000, ownerUid })).done, false);
  assert.equal((await db.get(`pulsePodiumJobs/${jobId}`)).data.cursor, 80);
  assert.equal((await processPodium(db, jobId, { now: week.cutoff + 9000, ownerUid })).done, true);
  for (const person of many.sellers) {
    const collection = await db.get(`pulsePodiumCollections/${store}-${person.id}`);
    assert.equal(Object.keys(collection.data.awards).length, 1);
    assert(Object.values(collection.data.awards)[0].tied);
    assert.equal(Object.values(collection.data.awards)[0].rank, 1);
  }
});

test('Planification Cloudflare : jours nommés SAT/SUN, sans ambiguïté de numérotation', async () => {
  const fs = await import('node:fs'),
    config = fs.readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8'),
    worker = fs.readFileSync(new URL('../worker/index.js', import.meta.url), 'utf8');
  for (const cron of ['0 8,15,16,17,18,19,22,23 * * SAT', '0 5 * * SUN']) {
    assert(config.includes(cron));
    assert(worker.includes(cron));
  }
});
