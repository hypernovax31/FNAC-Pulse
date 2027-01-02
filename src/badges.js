import { SALES_BADGE_FREQUENCIES, salesBadgeEdition } from './badge-editions.js';
import { presenceArtwork } from './geo-presence.js';
import { allocateBadgeRewards } from './badge-rewards.js';
import { goalTargets, normalizeWorkdays } from './goals.js';
import { updateExpandedBadges } from './badges-expanded.js';
import { saleDepartmentId } from './departments.js';
export const BADGES = [
  {
    id: 'first',
    name: 'Clap de départ',
    rule: 'Confirme ta première vente de service.',
    icon: 'clap',
    metal: 'gold',
  },
  {
    id: 'speed',
    name: 'Le bon tempo',
    rule: 'Confirme deux ventes de services espacées de 2 à 10 minutes.',
    icon: 'bolt',
    metal: 'silver',
  },
  {
    id: 'pillar',
    name: 'Pilier du Rayon',
    rule: 'Confirme au moins une vente sur chacun de tes 5 jours travaillés consécutifs.',
    icon: 'pillar',
    metal: 'bronze',
  },
  {
    id: 'overclock',
    name: 'Overclocking',
    rule: 'Dépasse 150 % de la cible quotidienne d’un service.',
    icon: 'chip',
    metal: 'silver',
  },
  {
    id: 'hat',
    name: 'Tour de passe-passe',
    rule: 'Vends 3 services différents dans la même journée.',
    icon: 'hat',
    metal: 'bronze',
  },
  {
    id: 'menu',
    name: 'Menu dégustation',
    rule: 'Vends 5 services différents dans la même journée.',
    icon: 'menu',
    metal: 'gold',
  },
  {
    id: 'bullseye',
    name: 'Dans le mille',
    rule: 'Atteins exactement la cible quotidienne d’un service.',
    icon: 'target',
    metal: 'silver',
  },
  {
    id: 'double',
    name: 'Double dose',
    rule: 'Atteins les cibles quotidiennes de 2 services le même jour.',
    icon: 'double',
    metal: 'bronze',
  },
  {
    id: 'triple',
    name: 'Triplé gagnant',
    rule: 'Atteins les cibles quotidiennes de 3 services le même jour.',
    icon: 'triple',
    metal: 'gold',
  },
  {
    id: 'smoke',
    name: 'Le compteur surchauffe',
    rule: 'Atteins 200 % de la cible quotidienne d’un service.',
    icon: 'gauge',
    metal: 'gold',
  },
  {
    id: 'swiss',
    name: 'Couteau suisse',
    rule: 'Vends chacun des services au cours du même mois.',
    icon: 'swiss',
    metal: 'silver',
  },
  {
    id: 'steady',
    name: 'La force tranquille',
    rule: 'Atteins une cible quotidienne sur chacun de tes 5 jours travaillés consécutifs.',
    icon: 'turtle',
    metal: 'bronze',
  },
  {
    id: 'fifty',
    name: 'Demi-centurion',
    rule: 'Cumule 50 ventes de services.',
    icon: '50',
    metal: 'silver',
  },
  {
    id: 'hundred',
    name: 'Un centime de légende',
    rule: 'Cumule 100 ventes de services.',
    icon: '100',
    metal: 'gold',
  },
  {
    id: 'weekly-piece',
    name: 'Le badge de la semaine',
    rule: 'Ouvre l’application chaque jour prévu au planning hebdomadaire de votre magasin.',
    short: 'ÉDITION HEBDOMADAIRE',
    icon: 'calendar-check',
    metal: 'platinum',
    repeat: 'week',
  },
  {
    id: 'weekly-ritual',
    name: 'Chaque jour compte',
    rule: 'Confirme au moins une vente de service chaque jour prévu au planning de la semaine.',
    short: 'UNE VENTE CHAQUE JOUR PRÉVU',
    icon: 'coffee',
    metal: 'copper',
    repeat: 'week',
  },
  {
    id: 'weekly-contract',
    name: 'Contrat rempli',
    rule: 'Atteins la cible hebdomadaire d’un service.',
    short: 'OBJECTIF HEBDOMADAIRE',
    icon: 'check',
    metal: 'emerald',
    repeat: 'week',
  },
  {
    id: 'seven',
    name: 'Sept à la maison',
    rule: 'Confirme 7 ventes de services dans la même journée.',
    short: '7 VENTES · 1 JOUR',
    icon: 'seven',
    metal: 'rose',
  },
  {
    id: 'ten-week',
    name: 'La dizaine qui fait plaisir',
    rule: 'Confirme 10 ventes de services dans la même semaine.',
    short: '10 VENTES · 1 SEMAINE',
    icon: 'ten',
    metal: 'cobalt',
  },
  {
    id: 'three-days',
    name: 'Jamais deux sans trois',
    rule: 'Confirme au moins une vente sur chacun de tes 3 jours travaillés consécutifs.',
    short: '3 JOURS TRAVAILLÉS',
    icon: 'steps',
    metal: 'copper',
  },
  {
    id: 'balanced',
    name: 'Sans favori',
    rule: 'Vends au moins 3 unités de chacun de 3 services différents dans la même semaine.',
    short: '3 SERVICES × 3 VENTES',
    icon: 'balance',
    metal: 'titanium',
  },
  {
    id: 'comeback',
    name: 'Le retour du héros',
    rule: 'Après un jour travaillé sans vente, atteins une cible quotidienne le jour travaillé suivant.',
    short: 'REBONDIR · OBJECTIF ATTEINT',
    icon: 'phoenix',
    metal: 'rose',
  },
  {
    id: 'metronome',
    name: 'Le métronome',
    rule: 'Atteins la cible hebdomadaire du même service pendant 3 semaines consécutives.',
    short: '3 SEMAINES · MÊME SERVICE',
    icon: 'pendulum',
    metal: 'emerald',
  },
  {
    id: 'four-weeks',
    name: 'Pas un feu de paille',
    rule: 'Confirme au moins une vente par semaine pendant 4 semaines consécutives.',
    short: '4 SEMAINES CONSÉCUTIVES',
    icon: 'lantern',
    metal: 'copper',
  },
  {
    id: 'quarter-thousand',
    name: 'Quart de millier',
    rule: 'Cumule 250 ventes de services.',
    short: '250 VENTES CONFIRMÉES',
    icon: '250',
    metal: 'titanium',
  },
  {
    id: 'half-thousand',
    name: 'Le demi-millénaire',
    rule: 'Cumule 500 ventes de services.',
    short: '500 VENTES CONFIRMÉES',
    icon: '500',
    metal: 'obsidian',
  },
  {
    id: 'attendance-fortnight',
    name: 'La quinzaine de présence',
    rule: 'Ouvre l’application chaque jour travaillé sur 15 jours consécutifs du mois.',
    short: 'PRÉSENCE · QUINZAINE',
    icon: 'calendar-fifteen',
    metal: 'rose',
    repeat: 'fortnight',
  },
  {
    id: 'attendance-month',
    name: 'Le médaillon du Mois',
    rule: 'Ouvre l’application chaque jour prévu au planning mensuel de ton magasin.',
    short: 'PRÉSENCE · MOIS COMPLET',
    icon: 'sun',
    metal: 'gold',
    repeat: 'month',
  },
  {
    id: 'attendance-quarter',
    name: 'La médaille du Trimestre',
    rule: 'Ouvre l’application chaque jour travaillé du trimestre.',
    short: 'PRÉSENCE · TRIMESTRE',
    icon: 'three-branch-tree',
    metal: 'titanium',
    repeat: 'quarter',
  },
  {
    id: 'hour-sprinter',
    name: 'Sprinteur de l’heure',
    rule: 'Confirme 5 ventes de services en 60 minutes.',
    short: '5 VENTES · 60 MIN',
    icon: 'stopwatch',
    metal: 'cobalt',
  },
  {
    id: 'hour-champion',
    name: 'Champion de l’heure',
    rule: 'Confirme 10 ventes de services en 60 minutes.',
    short: '10 VENTES · 60 MIN',
    icon: 'crown-clock',
    metal: 'obsidian',
  },
  {
    id: 'podium-1',
    name: 'L’or du podium',
    rule: 'Termine 1er en services de ton département sur l’ensemble de la semaine.',
    short: '1ER · PODIUM HEBDOMADAIRE',
    icon: 'podium-gold',
    metal: 'gold',
    repeat: 'podium',
  },
  {
    id: 'podium-2',
    name: 'L’argent du podium',
    rule: 'Termine 2ème en services de ton département sur l’ensemble de la semaine.',
    short: '2E · PODIUM HEBDOMADAIRE',
    icon: 'podium-silver',
    metal: 'silver',
    repeat: 'podium',
  },
  {
    id: 'podium-3',
    name: 'Le bronze du podium',
    rule: 'Termine 3ème en services de ton département sur l’ensemble de la semaine.',
    short: '3E · PODIUM HEBDOMADAIRE',
    icon: 'podium-bronze',
    metal: 'bronze',
    repeat: 'podium',
  },
  {
    id: 'attendance-year',
    name: 'La médaille de l’année',
    rule: 'Ouvre l’application chaque jour prévu au planning annuel de votre magasin.',
    short: 'PRÉSENCE · ANNÉE COMPLÈTE',
    icon: 'gem',
    metal: 'heirloom',
    repeat: 'year',
  },
];
export const CUMUL_BADGE_IDS = ['fifty', 'hundred', 'quarter-thousand', 'half-thousand'];
for (const badge of BADGES) {
  if (SALES_BADGE_FREQUENCIES[badge.id]) badge.repeat = SALES_BADGE_FREQUENCIES[badge.id];
  badge.condition = badge.rule;
  if (['metronome', 'balanced', 'four-weeks'].includes(badge.id)) badge.retired = true;
}
export const LEGACY_BADGE_IDS = BADGES.slice(0, 14).map((b) => b.id);
const SHORTS = {
  first: 'PREMIÈRE VENTE',
  speed: '2 VENTES · 2 À 10 MIN',
  pillar: '5 JOURS TRAVAILLÉS',
  overclock: 'PLUS DE 150 %',
  hat: '3 SERVICES · 1 JOUR',
  menu: '5 SERVICES · 1 JOUR',
  bullseye: 'CIBLE EXACTE',
  double: '2 OBJECTIFS · 1 JOUR',
  triple: '3 OBJECTIFS · 1 JOUR',
  smoke: '200 % DE LA CIBLE',
  swiss: 'TOUS LES SERVICES · 1 MOIS',
  steady: '5 JOURS · OBJECTIF ATTEINT',
  fifty: '50 VENTES CONFIRMÉES',
  hundred: '100 VENTES CONFIRMÉES',
};
for (const badge of BADGES) if (!badge.short) badge.short = SHORTS[badge.id];
export const RANKS = [
  [0, 'Nouvelle recrue du rayon'],
  [2, 'Apprenti du bip'],
  [4, 'Agent très spécial'],
  [6, 'Architecte du service'],
  [9, 'Légende du rayon'],
  [14, 'Boss de fin de magasin'],
];
export function badgeRank(count) {
  return [...RANKS].reverse().find(([n]) => count >= n)?.[1] || RANKS[0][1];
}
// Les rangs historiques restent stables ; chaque édition gagnée vaut une médaille.
export function medalCount(awards) {
  return new Set((awards || []).map((a) => a.id)).size;
}
export function nextBadgeRank(count) {
  return RANKS.find(([n]) => n > count) || null;
}
export function badgeForAward(award) {
  const model = BADGES.find((b) => b.id === (award.badgeId || award.id.split(':')[0]));
  if (!model) return null;
  const historical = !award.geoPresence && ['weekly-piece', 'attendance-month'].includes(model.id);
  const artwork = historical ? null : presenceArtwork({ ...model, modelId: model.id }, award);
  const variant = Number(award.variant) || 0,
    metals = ['cobalt', 'rose', 'emerald', 'titanium', 'copper', 'obsidian', 'gold', 'silver'];
  return {
    ...model,
    id: award.id,
    modelId: model.id,
    edition: award.edition || '',
    historical,
    ...(historical
      ? { metal: model.id === 'weekly-piece' ? metals[variant % metals.length] : 'emerald' }
      : {}),
    ...(artwork ? { artwork, metal: artwork.metal } : {}),
    ...(!award.geoPresence && ['weekly-piece', 'attendance-month'].includes(model.id)
      ? {
          rule: 'Édition historique obtenue avant la nouvelle règle de présence géolocalisée. Ta médaille reste dans ta collection.',
        }
      : {}),
    ...(model.repeat === 'podium'
      ? {
          short: `${award.rank === 1 ? '1ER' : `${award.rank}E`}${award.tied ? ' EX ÆQUO' : ''} · ${award.score} VENTES`,
          podium: true,
          tied: award.tied,
          departmentName: award.departmentName,
        }
      : {}),
  };
}
export function consecutiveDays(days, date, workdays, predicate) {
  const schedule = normalizeWorkdays(workdays);
  let streak = 0;
  const cursor = new Date(date + 'T12:00:00Z');
  for (let i = 0; i < 370; i++) {
    const key = cursor.toISOString().slice(0, 10);
    if (schedule.includes(cursor.getUTCDay())) {
      if (!predicate(days[key])) break;
      streak++;
    }
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}
export function badgeDay(
  sales,
  { date, goals, workdays, departmentId, rulesVersion = 2, rulesAt = 0 },
) {
  const rows = sales
    .filter(
      (s) =>
        !s.deletedAt &&
        s.source === 'sale' &&
        s.businessDate === date &&
        saleDepartmentId(s) === departmentId,
    )
    .sort(
      (a, b) =>
        Date.parse(a.createdAt) - Date.parse(b.createdAt) ||
        String(a.id).localeCompare(String(b.id)),
    );
  const counts = {},
    events = {},
    serviceFirstAt = {},
    reached = new Set();
  let reachedAt = null;
  let speed = false,
    exact = false,
    overclock = false,
    smoke = false;
  let speedLeft = 0;
  for (let i = 0; i < rows.length; i++) {
    const sale = rows[i],
      service = Number(sale.serviceId),
      count = (counts[service] = (counts[service] || 0) + 1);
    const at = Date.parse(sale.createdAt),
      target = goalTargets(goals?.[`s${service}`], date, workdays)?.day;
    if (serviceFirstAt[service] === undefined) serviceFirstAt[service] = at;
    const unlock = (id) => {
      if (!events[id]) events[id] = at;
    };
    if (i === 0) unlock('first');
    if (rulesVersion === 1) {
      if (i > 0 && at - Date.parse(rows[i - 1].createdAt) < 10000) {
        speed = true;
        unlock('speed');
      }
    } else {
      while (
        speedLeft < i &&
        (at - Date.parse(rows[speedLeft].createdAt) > 600000 ||
          Date.parse(rows[speedLeft].createdAt) < rulesAt)
      )
        speedLeft++;
      if (
        speedLeft < i &&
        at - Date.parse(rows[speedLeft].createdAt) >= 120000 &&
        Date.parse(rows[speedLeft].createdAt) >= rulesAt
      ) {
        speed = true;
        unlock('speed');
      }
    }
    const distinct = Object.keys(counts).length;
    if (distinct >= 3) unlock('hat');
    if (distinct >= 5) unlock('menu');
    if (target > 0) {
      if (count === target) {
        exact = true;
        unlock('bullseye');
      }
      if (count >= target) {
        reached.add(service);
        if (reachedAt === null) reachedAt = at;
      }
      if (count > (rulesVersion === 1 ? 1.2 : 1.5) * target) {
        overclock = true;
        unlock('overclock');
      }
      if (count >= 2 * target) {
        smoke = true;
        unlock('smoke');
      }
      if (reached.size >= 2) unlock('double');
      if (reached.size >= 3) unlock('triple');
    }
  }
  return {
    date,
    count: rows.length,
    services: Object.keys(counts).map(Number),
    reached: reached.size,
    speed,
    exact,
    overclock,
    smoke,
    events,
    serviceFirstAt,
    reachedAt,
    lastAt: rows.length ? Date.parse(rows.at(-1).createdAt) : null,
    firstAt: rows.length ? Date.parse(rows[0].createdAt) : null,
  };
}
export function updateBadgeProgress(
  previous,
  {
    sales,
    date,
    goals,
    workdays,
    departmentId,
    serviceIds,
    startedAt,
    now,
    sellerName,
    storeName,
    storeId,
    sellerId,
    expandedAt = Infinity,
    presence = false,
    workdaysHistory = [],
    rewardPolicyAt = Infinity,
    geoRequired = false,
    rulesVersion = 2,
    rulesAt = 0,
    editionsAt = Infinity,
  },
) {
  const state = previous || {},
    days = { ...(state.days || {}) },
    awards = { ...(state.awards || {}) };
  const valid = sales.filter(
    (s) =>
      Number(s.sellerId) === Number(sellerId) &&
      Number.isFinite(Date.parse(s.createdAt)) &&
      Date.parse(s.createdAt) >= startedAt &&
      Date.parse(s.createdAt) <= now - 6000,
  );
  const dates = [
    ...new Set([
      ...valid.map((s) => s.businessDate),
      date,
      ...Object.keys(days).filter((d) => d >= (state.through || date)),
    ]),
  ]
    .filter((d) => d <= date && /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort();
  let total = state.total || 0;
  const candidates = {};
  const makeAward = (id, at, extra = {}) => ({
    id,
    obtainedAt: new Date(at).toISOString(),
    validatedAt: new Date(now).toISOString(),
    sellerName: String(sellerName || '').split(/\s+/)[0],
    storeName,
    storeId,
    sellerId,
    ...extra,
  });
  const grant = (id, at, extra = {}) => {
    if (!Number.isFinite(at)) return;
    if (Number.isFinite(editionsAt) && SALES_BADGE_FREQUENCIES[id]) {
      if (at < editionsAt) return;
      const edition = salesBadgeEdition(id, at);
      id = edition.id;
      extra = { ...extra, ...edition.extra };
    }
    if (
      ['metronome', 'balanced', 'four-weeks'].includes(id.split(':')[0]) ||
      (['speed', 'overclock', 'steady', 'weekly-ritual', 'attendance-fortnight'].includes(
        id.split(':')[0],
      ) &&
        at < rulesAt) ||
      awards[id] ||
      !Number.isFinite(at)
    )
      return;
    const passive = id.startsWith('weekly-piece:') || id.startsWith('attendance-');
    if (Number.isFinite(rewardPolicyAt) && !passive) {
      if (!candidates[id]) candidates[id] = { at, extra };
      return;
    }
    awards[id] = makeAward(id, at, extra);
  };
  for (const d of dates) {
    const before = total,
      prior = days[d]?.count || 0;
    const current = badgeDay(valid, {
      date: d,
      goals,
      workdays,
      departmentId,
      rulesVersion,
      rulesAt,
    });
    total += current.count - prior;
    days[d] = current;
    for (const [id, at] of Object.entries(current.events)) grant(id, at);
    const rows = valid
      .filter(
        (s) =>
          s.businessDate === d &&
          !s.deletedAt &&
          s.source === 'sale' &&
          saleDepartmentId(s) === departmentId,
      )
      .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
    for (const [threshold, id] of [
      [50, 'fifty'],
      [100, 'hundred'],
    ])
      if (total >= threshold && rows.length)
        grant(
          id,
          Date.parse(
            rows[Math.max(0, Math.min(rows.length - 1, threshold - (before - prior) - 1))]
              .createdAt,
          ),
        );
    if (consecutiveDays(days, d, workdays, (x) => x?.count > 0) >= 5)
      grant('pillar', current.firstAt);
    if (consecutiveDays(days, d, workdays, (x) => x?.reached > 0) >= (rulesVersion === 1 ? 3 : 5))
      grant('steady', current.reachedAt);
    const month = Object.values(days).filter(
      (x) => x.date <= d && x.date.slice(0, 7) === d.slice(0, 7),
    );
    const firstService = (id) =>
      Math.min(
        ...month
          .filter((x) => x.services.includes(Number(id)))
          .map((x) => x.serviceFirstAt?.[id] ?? x.lastAt),
      );
    if (
      serviceIds.length &&
      serviceIds.every((id) => month.some((x) => x.services.includes(Number(id))))
    )
      grant('swiss', Math.max(...serviceIds.map(firstService)));
  }
  // Les agrégats des 45 derniers jours suffisent aux mois et séries ; total à vie conservé.
  const cutoff = new Date(date + 'T12:00:00Z');
  cutoff.setUTCDate(cutoff.getUTCDate() - 45);
  for (const d of Object.keys(days)) if (d < cutoff.toISOString().slice(0, 10)) delete days[d];
  const expanded = Number.isFinite(expandedAt)
    ? updateExpandedBadges(state, {
        sales: valid,
        date,
        goals,
        workdays,
        workdaysHistory,
        departmentId,
        expandedAt,
        now,
        presence,
        grant,
        total,
        geoRequired,
        rulesVersion,
        rulesAt,
      })
    : {};
  const rewardState = {
    ...state,
    pendingRewards: Object.fromEntries(
      Object.entries(state.pendingRewards || {}).filter(
        ([id, p]) =>
          (!Number.isFinite(editionsAt) || !SALES_BADGE_FREQUENCIES[id]) &&
          (!['speed', 'overclock', 'steady', 'weekly-ritual'].includes(id.split(':')[0]) ||
            p.at >= rulesAt),
      ),
    ),
  };
  const allocation = Number.isFinite(rewardPolicyAt)
    ? allocateBadgeRewards(
        rewardState,
        candidates,
        valid.filter(
          (s) => !s.deletedAt && s.source === 'sale' && saleDepartmentId(s) === departmentId,
        ),
        { now, policyAt: rewardPolicyAt, makeAward },
      )
    : {};
  Object.assign(awards, allocation.awarded || {});
  delete allocation.awarded;
  return {
    ...expanded,
    ...allocation,
    days,
    total: Math.max(0, total),
    awards,
    through: date,
    startedAt,
  };
}
