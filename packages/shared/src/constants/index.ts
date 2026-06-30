import { PlanTier } from '../enums';

export interface PlanLimits {
  sites: number;
  keywords: number;
  teamMembers: number;
  apiCallsPerMonth: number;
}

export const PLAN_LIMITS: Record<PlanTier, PlanLimits> = {
  [PlanTier.Free]: {
    sites: 1,
    keywords: 10,
    teamMembers: 1,
    apiCallsPerMonth: 1000,
  },
  [PlanTier.Pro]: {
    sites: 10,
    keywords: 250,
    teamMembers: 5,
    apiCallsPerMonth: 50000,
  },
  [PlanTier.Agency]: {
    sites: 100,
    keywords: 5000,
    teamMembers: 25,
    apiCallsPerMonth: 1000000,
  },
};
