// Subscription plans and their monthly generation limits.
// Change the numbers here any time; the server checks them on every request.
export const PLAN_LIMITS = {
  pending: 0, // new sign-ups waiting for private-beta approval
  beta: 100, // approved private-beta testers
  free: 100,
  pro: 300,
};

export const PLAN_LABELS = {
  pending: "Waiting for approval",
  beta: "Private beta",
  free: "Free",
  pro: "Pro",
};

export function limitFor(plan) {
  return PLAN_LIMITS[plan] ?? 0;
}

// Limits reset on the 1st day of each month, Philippine time (UTC+8).
export function startOfMonthManila(now = new Date()) {
  const EIGHT_HOURS = 8 * 60 * 60 * 1000;
  const manila = new Date(now.getTime() + EIGHT_HOURS);
  return new Date(Date.UTC(manila.getUTCFullYear(), manila.getUTCMonth(), 1) - EIGHT_HOURS);
}
