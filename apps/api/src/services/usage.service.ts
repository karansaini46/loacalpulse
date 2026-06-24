import { PlanTier } from '@localpulse/shared';
import { supabaseAdmin } from '../lib/supabase';
import { getRedis } from '../lib/redis';
import { AppError } from '../lib/errors';
import { PLAN_LIMITS, LimitResource } from '../constants/plans';

const USAGE_CACHE_TTL_SECONDS = 60;

export interface UsageStats {
  sites: number;
  keywords: number;
  businesses: number;
  appointmentsThisMonth: number;
}

/**
 * Fetches the current resource usage counts for an organization.
 * Results are cached in Redis for 60 seconds to avoid hitting the DB on every request.
 */
export async function getCurrentUsage(orgId: string): Promise<UsageStats> {
  const redis = getRedis();
  const cacheKey = `usage:${orgId}`;

  // Try cache first
  if (redis) {
    try {
      const cached = await redis.get(cacheKey);
      if (cached) {
        return JSON.parse(cached) as UsageStats;
      }
    } catch (err) {
      console.error('Redis read error for usage cache:', err instanceof Error ? err.message : err);
    }
  }

  // Query all counts in parallel
  const startOfMonth = new Date(
    Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1)
  ).toISOString();

  const [sitesResult, keywordsResult, businessesResult, appointmentsResult] =
    await Promise.all([
      supabaseAdmin
        .from('sites')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', orgId),
      supabaseAdmin
        .from('keywords')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', orgId),
      supabaseAdmin
        .from('businesses')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', orgId),
      supabaseAdmin
        .from('appointments')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', orgId)
        .gte('created_at', startOfMonth),
    ]);

  // Throw on any DB errors
  for (const result of [sitesResult, keywordsResult, businessesResult, appointmentsResult]) {
    if (result.error) {
      throw new Error(`Failed to query usage: ${result.error.message}`);
    }
  }

  const usage: UsageStats = {
    sites: sitesResult.count ?? 0,
    keywords: keywordsResult.count ?? 0,
    businesses: businessesResult.count ?? 0,
    appointmentsThisMonth: appointmentsResult.count ?? 0,
  };

  // Write to cache
  if (redis) {
    try {
      await redis.set(cacheKey, JSON.stringify(usage), 'EX', USAGE_CACHE_TTL_SECONDS);
    } catch (err) {
      console.error('Redis write error for usage cache:', err instanceof Error ? err.message : err);
    }
  }

  return usage;
}

/**
 * Maps a LimitResource key to its corresponding field in UsageStats.
 */
function getUsageForResource(usage: UsageStats, resource: LimitResource): number {
  switch (resource) {
    case 'sites':
      return usage.sites;
    case 'keywords':
      return usage.keywords;
    case 'businesses':
      return usage.businesses;
    case 'appointmentsPerMonth':
      return usage.appointmentsThisMonth;
    case 'seats':
      return 0; // Seat counting is handled by the organization service
    default: {
      const _exhaustive: never = resource;
      throw new Error(`Unknown resource: ${_exhaustive}`);
    }
  }
}

/**
 * Checks whether the organization has exceeded the plan limit for a given resource.
 * Throws AppError with PLAN_LIMIT_REACHED if the limit is exceeded.
 * Returns void on success (within limits or unlimited).
 */
export async function checkLimit(
  orgId: string,
  planTier: PlanTier,
  resource: LimitResource
): Promise<void> {
  const planKey = planTier as keyof typeof PLAN_LIMITS;
  const limit = PLAN_LIMITS[planKey][resource];

  // -1 means unlimited (agency plan)
  if (limit === -1) {
    return;
  }

  const usage = await getCurrentUsage(orgId);
  const current = getUsageForResource(usage, resource);

  if (current >= limit) {
    throw new AppError(
      403,
      'PLAN_LIMIT_REACHED',
      `You have reached the limit of ${limit} ${resource}. Upgrade your plan to add more.`
    );
  }
}

/**
 * Invalidates the cached usage stats for an organization.
 * Must be called after any mutation that creates or deletes a tracked resource.
 */
export async function invalidateUsageCache(orgId: string): Promise<void> {
  const redis = getRedis();
  if (!redis) return;

  try {
    await redis.del(`usage:${orgId}`);
  } catch (err) {
    console.error('Redis delete error for usage cache:', err instanceof Error ? err.message : err);
  }
}
