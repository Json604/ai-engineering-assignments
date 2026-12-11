// Deterministic, Gemini-independent calendar maths (UTC, inclusive of today AND the deadline).
const DAY_MS = 24 * 60 * 60 * 1000;
export const MAX_PLAN_DAYS = 30;

export function startOfUtcDay(date) {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

export function inclusiveDays(deadline, now = new Date()) {
  return Math.round((startOfUtcDay(deadline) - startOfUtcDay(now)) / DAY_MS) + 1;
}

/** Returns { ok:true, days, availableHours } or { ok:false, error }. */
export function validateWindow(goal, now = new Date()) {
  const days = inclusiveDays(goal.deadline, now);
  if (days <= 0) return { ok: false, error: "Study goal deadline has already passed" };
  if (days > MAX_PLAN_DAYS) return { ok: false, error: `AI plans support up to ${MAX_PLAN_DAYS} days; this goal has ${days}` };
  return { ok: true, days, availableHours: days * goal.hoursPerDay };
}
