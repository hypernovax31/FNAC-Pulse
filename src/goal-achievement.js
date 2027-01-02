import { goalTargets } from './goals.js';
import { sellerDepartmentId, saleDepartmentId } from './departments.js';

export const ACHIEVEMENT_DELAY_MS = 6000;
export function achievementMessage(serviceName, sellerName) {
  const first =
    String(sellerName || 'Un vendeur')
      .trim()
      .split(/\s+/)[0] || 'Un vendeur';
  const service = String(serviceName || 'ce service').trim();
  return `🎉 ${first} a atteint son objectif du jour sur ${service} ! 🎯`;
}
// Aucun objectif individuel ni planning n'est exposé aux collègues.
export function reachedDailyGoals(people, services, sales, date, now = Date.now()) {
  const result = [];
  for (const person of people) {
    if (!person.active || person.deletingJob) continue;
    const departmentId = sellerDepartmentId(person);
    for (const service of services) {
      const target = goalTargets(person.goals?.[`s${service.id}`], date, person.workdays)?.day;
      if (!Number.isInteger(target) || target <= 0) continue;
      const count = sales.filter(
        (s) =>
          Number(s.sellerId) === Number(person.id) &&
          Number(s.serviceId) === Number(service.id) &&
          s.businessDate === date &&
          !s.deletedAt &&
          saleDepartmentId(s) === departmentId &&
          Number.isFinite(Date.parse(s.createdAt)) &&
          Date.parse(s.createdAt) <= now - ACHIEVEMENT_DELAY_MS,
      ).length;
      if (count >= target)
        result.push({
          sellerId: Number(person.id),
          serviceId: Number(service.id),
          departmentId,
          sellerName: person.name,
          serviceName: service.name,
          date,
        });
    }
  }
  return result;
}
export function achievementSeenKey(event) {
  return `fnac-pulse-goal-seen:${event.storeId}:${event.date}:${event.sellerId}:${event.serviceId}`;
}
