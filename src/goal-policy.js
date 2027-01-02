import { GOAL_LIMIT, GOAL_PERIODS, goalReference, goalTargets, validGoalValues } from './goals.js';

function validReference(value) {
  return (
    !!value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    GOAL_PERIODS.includes(value.period) &&
    Number.isInteger(value.amount) &&
    value.amount >= 0 &&
    value.amount <= GOAL_LIMIT
  );
}
export function goalMinimum(entry) {
  const value = entry?.minimum;
  return validReference(value) && value.amount > 0
    ? { period: value.period, amount: value.amount }
    : null;
}

// Aucune des trois cibles calculées ne peut passer sous celle du minimum.
export function meetsGoalMinimum(values, minimum, date, workdays) {
  const ref = goalReference(values);
  if (!ref) return false;
  if (ref.period === minimum.period) return ref.amount >= minimum.amount;
  if (!date) return false;
  const targets = goalTargets(values, date, workdays);
  const floor = goalTargets({ [minimum.period]: minimum.amount }, date, workdays);
  return (
    !!targets &&
    !!floor &&
    targets[minimum.period] >= minimum.amount &&
    GOAL_PERIODS.every((p) => targets[p] >= floor[p])
  );
}

export function minimumGoalAmount(period, minimum, date, workdays) {
  if (!minimum) return 0;
  if (period === minimum.period) return minimum.amount;
  const allowed = (amount) => meetsGoalMinimum({ [period]: amount }, minimum, date, workdays);
  if (!allowed(GOAL_LIMIT)) return null;
  let low = 1,
    high = GOAL_LIMIT;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (allowed(mid)) high = mid;
    else low = mid + 1;
  }
  return low;
}

// Fonction commune au Worker et au serveur de développement. Les entrées
// historiques sans « minimum » restent libres jusqu'à une action admin.
export function updateGoalEntry(previous, values, { admin = false, date, workdays } = {}) {
  if (!validGoalValues(values)) throw new Error('Objectif invalide.');
  const reference = goalReference(values),
    minimum = goalMinimum(previous);
  const fields = Object.fromEntries(
    GOAL_PERIODS.map((period) => [period, values[period] === 0 ? null : values[period]]),
  );
  if (admin) {
    // Une suppression administrative explicite efface cible et minimum.
    if (!reference) return fields;
    const previousPersonal = validReference(previous?.personal)
      ? previous.personal
      : !minimum
        ? goalReference(previous)
        : null;
    // Une hausse personnelle est préservée lorsque la référence reste la même.
    // Un changement de période par l'admin définit une nouvelle référence.
    const personal =
      previousPersonal?.period === reference.period
        ? { period: previousPersonal.period, amount: previousPersonal.amount }
        : null;
    if (personal) fields[reference.period] = Math.max(reference.amount, personal.amount);
    return { ...fields, minimum: reference, ...(personal ? { personal } : {}) };
  }
  // Ne jamais traiter un minimum corrompu comme s'il n'existait pas.
  if (previous?.minimum != null && !minimum && !validReference(previous.minimum))
    throw new Error('Minimum administrateur illisible. Contactez un administrateur.');
  if (minimum) {
    if (!reference || !meetsGoalMinimum(fields, minimum, date, workdays))
      throw new Error('Respectez le minimum fixé par l’administrateur.');
    return { ...fields, minimum, personal: reference };
  }
  return fields;
}
