export const PLAN_LIMITS = {
  free: { sites: 1, keywords: 5, businesses: 1, appointmentsPerMonth: 20, seats: 1 },
  pro: { sites: 10, keywords: 50, businesses: 3, appointmentsPerMonth: 200, seats: 5 },
  agency: { sites: -1, keywords: -1, businesses: -1, appointmentsPerMonth: -1, seats: -1 },
} as const;

export type LimitResource = keyof typeof PLAN_LIMITS.free;
