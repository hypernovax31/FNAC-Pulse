import { latestPodiumWeek, storeTimeZone, podiumWinners } from '../src/podium.js';
import { shiftDate, dateKey } from '../src/badge-calendar.js';
import { sellerStoreId } from '../src/catalog.js';
import { salesGeneration } from '../src/sales-reset.js';
const pre = (doc) => (doc ? { updateTime: doc.updateTime } : { exists: false });
const conflict = (e) =>
  e?.status === 409 || ['ABORTED', 'FAILED_PRECONDITION', 'ALREADY_EXISTS'].includes(e?.code);
export async function podiumLaunch(db, now) {
  let doc = await db.get('pulseBadgeConfig/podium-v1');
  if (!doc) {
    try {
      await db.commit([
        db.write('pulseBadgeConfig/podium-v1', { startedAt: now }, { exists: false }),
      ]);
    } catch (e) {
      if (!conflict(e)) throw e;
    }
    doc = await db.get('pulseBadgeConfig/podium-v1');
  }
  return doc;
}
export async function enqueuePodium(db, env, catalog, storeId, now) {
  const launch = await podiumLaunch(db, now),
    store = catalog.stores.find((s) => s.id === storeId);
  if (!store) return;
  const week = latestPodiumWeek(now, storeTimeZone(store));
  if (week.cutoff <= launch.data.startedAt) return;
  const id = `${storeId}--${week.start}`,
    path = `pulsePodiumJobs/${id}`;
  let job = await db.get(path);
  if (job?.data.status === 'done') return;
  if (!job) {
    try {
      await db.commit([
        db.write(
          path,
          { storeId, week, startedAt: launch.data.startedAt, status: 'pending' },
          { exists: false },
        ),
      ]);
    } catch (e) {
      if (!conflict(e)) throw e;
    }
  }
  if (env.PULSE_QUEUE?.sendBatch)
    await env.PULSE_QUEUE.sendBatch([
      {
        body: { kind: 'weekly-podium', jobId: id },
        delaySeconds: Math.max(0, Math.ceil((week.cutoff + 6000 - now) / 1000)),
      },
    ]);
}
export async function schedulePodiums(db, env, catalog, now) {
  const stores = [
    ...new Set(
      (catalog.sellers || [])
        .filter((s) => s.active !== false && s.active !== 0 && !s.deletingJob)
        .map(sellerStoreId),
    ),
  ];
  // Crons en heure UTC : on ne soumet que les magasins dont 19 h vient de sonner.
  for (const storeId of stores) {
    const store = catalog.stores.find((s) => s.id === storeId);
    if (!store || store.active === false || store.active === 0) continue;
    const week = latestPodiumWeek(now, storeTimeZone(store));
    if (now - week.cutoff >= 0 && now - week.cutoff < 120000)
      await enqueuePodium(db, env, catalog, storeId, now);
  }
}
export async function processPodium(db, jobId, { now, ownerUid }) {
  const path = `pulsePodiumJobs/${jobId}`;
  let job = await db.get(path);
  if (!job || job.data.status === 'done') return { done: true };
  if (now < job.data.week.cutoff + 6000)
    return { wait: Math.ceil((job.data.week.cutoff + 6000 - now) / 1000) };
  if (job.data.status === 'pending') {
    const { storeId, week, startedAt } = job.data;
    const [catalog, marker, guard] = await Promise.all([
      db.get('pulse/catalog'),
      db.get(`pulseStores/${storeId}/sales/~sales-reset~`),
      db.get(`pulseStores/${storeId}/private/revision`),
    ]);
    if (!catalog) throw Error('Catalogue absent');
    let rows = [],
      afterDate = '',
      afterId = '',
      complete = false;
    // businessDate est historique Paris : élargir la requête, puis filtrer les
    // instants réels dans le fuseau du magasin, notamment en outre-mer.
    const start = shiftDate(dateKey(week.from), -1),
      end = shiftDate(dateKey(week.cutoff), 1);
    for (let page = 0; page < 20; page++) {
      const batch = await db.salesPeriodPage(`pulseStores/${storeId}/sales`, {
        start,
        end,
        limit: 500,
        afterDate,
        afterId,
      });
      rows.push(...batch.map((x) => ({ ...x.data, id: x.id })));
      if (batch.length < 500) {
        complete = true;
        break;
      }
      afterDate = batch.at(-1).data.businessDate;
      afterId = batch.at(-1).id;
    }
    if (!complete) throw Error('Classement incomplet : aucune médaille partielle');
    const winners = podiumWinners(catalog.data, storeId, rows, {
      week,
      startedAt,
      generation: salesGeneration(marker?.data),
    });
    // Geler le classement avant la livraison : les annulations/corrections
    // ultérieures ne réécrivent pas une remise déjà validée.
    await db.commit([
      db.verify('pulse/catalog', pre(catalog)),
      db.verify(`pulseStores/${storeId}/sales/~sales-reset~`, pre(marker)),
      db.verify(`pulseStores/${storeId}/private/revision`, pre(guard)),
      db.write(
        path,
        { ...job.data, status: 'delivering', winners, cursor: 0, frozenAt: now },
        pre(job),
      ),
    ]);
    job = await db.get(path);
  }
  const { winners, cursor = 0 } = job.data,
    chunk = winners.slice(cursor, cursor + 80);
  const identities = [...new Set(chunk.map((x) => x.sellerId))],
    uids = await Promise.all(identities.map((id) => ownerUid(job.data.storeId, id))),
    paths = uids.map((uid) => `pulsePodiumCollections/${uid}`),
    docs = await db.getMany(paths),
    writes = [];
  identities.forEach((sellerId, index) => {
    const awards = { ...(docs[index]?.data.awards || {}) };
    for (const winner of chunk.filter((x) => x.sellerId === sellerId))
      awards[winner.award.id] ??= winner.award;
    writes.push(
      db.write(paths[index], { storeId: job.data.storeId, sellerId, awards }, pre(docs[index])),
    );
  });
  const next = cursor + chunk.length,
    done = next >= winners.length;
  writes.push(
    db.write(path, { ...job.data, cursor: next, status: done ? 'done' : 'delivering' }, pre(job)),
  );
  await db.commit(writes);
  return { done };
}
