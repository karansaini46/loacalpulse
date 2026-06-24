import { supabaseAdmin } from '../lib/supabase';
import { AppError } from '../lib/errors';
import { addImmediateCheck } from '../lib/queue';
import { redisPublisher } from '../lib/redis';
import { invalidateUsageCache } from './usage.service';
import type { CreateSiteInput, UpdateSiteInput } from '../schemas/site.schema';
import type { SiteWithStatus, SiteDetail, UptimeCheck, Incident } from '@localpulse/shared';
import { IncidentStatus } from '@localpulse/shared';

/**
 * Creates a new site for the organization.
 * Inserts into DB, enqueues the first check, sets up repeatable checks,
 * and invalidates the usage cache.
 */
export async function createSite(
  orgId: string,
  data: CreateSiteInput
): Promise<Record<string, unknown>> {
  const { data: site, error } = await supabaseAdmin
    .from('sites')
    .insert({
      organization_id: orgId,
      name: data.name,
      url: data.url,
      check_interval_seconds: data.checkIntervalSeconds,
      uptime_enabled: data.uptimeEnabled,
      analytics_enabled: data.analyticsEnabled,
    })
    .select('*')
    .single();

  if (error || !site) {
    throw new AppError(500, 'INTERNAL_SERVER_ERROR', `Failed to create site: ${error?.message}`);
  }

  // Enqueue first check immediately (non-blocking)
  addImmediateCheck(site.id).catch((err) =>
    console.error('Failed to enqueue immediate check:', err)
  );

  // Publish event so monitor service can set up repeatable job
  redisPublisher.publish('site:created', JSON.stringify({
    id: site.id,
    check_interval_seconds: site.check_interval_seconds
  })).catch((err) => console.error('Failed to publish site:created event:', err));

  // Invalidate usage cache since we just created a resource
  await invalidateUsageCache(orgId);

  return site;
}

/**
 * Fetches all sites for an organization with latest check status and 7-day uptime.
 */
export async function getSites(orgId: string): Promise<SiteWithStatus[]> {
  // Get all sites for the org
  const { data: sites, error } = await supabaseAdmin
    .from('sites')
    .select('*')
    .eq('organization_id', orgId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new AppError(500, 'INTERNAL_SERVER_ERROR', `Failed to fetch sites: ${error.message}`);
  }

  if (!sites || sites.length === 0) return [];

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  // Enrich each site with uptime stats
  const enriched = await Promise.all(
    sites.map(async (site) => {
      // Get latest check for response time
      const { data: latestCheck } = await supabaseAdmin
        .from('uptime_checks')
        .select('response_time_ms')
        .eq('site_id', site.id)
        .order('checked_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      // Calculate 7-day uptime %
      const { count: totalChecks } = await supabaseAdmin
        .from('uptime_checks')
        .select('*', { count: 'exact', head: true })
        .eq('site_id', site.id)
        .gte('checked_at', sevenDaysAgo);

      const { count: upChecks } = await supabaseAdmin
        .from('uptime_checks')
        .select('*', { count: 'exact', head: true })
        .eq('site_id', site.id)
        .eq('status', 'up')
        .gte('checked_at', sevenDaysAgo);

      const uptimePercentage =
        totalChecks && totalChecks > 0
          ? Math.round(((upChecks ?? 0) / totalChecks) * 1000) / 10
          : null;

      return {
        id: site.id,
        organizationId: site.organization_id,
        name: site.name,
        url: site.url,
        isActive: site.is_active,
        uptimeEnabled: site.uptime_enabled,
        analyticsEnabled: site.analytics_enabled,
        checkIntervalSeconds: site.check_interval_seconds,
        lastStatus: site.last_status,
        lastCheckedAt: site.last_checked_at,
        createdAt: site.created_at,
        updatedAt: site.updated_at,
        uptimePercentage,
        responseTimeMs: latestCheck?.response_time_ms ?? null,
      } satisfies SiteWithStatus;
    })
  );

  return enriched;
}

/**
 * Fetches a single site with detail: last 24h checks, open incidents, 30d uptime.
 */
export async function getSiteById(siteId: string, orgId: string): Promise<SiteDetail> {
  const { data: site, error } = await supabaseAdmin
    .from('sites')
    .select('*')
    .eq('id', siteId)
    .eq('organization_id', orgId)
    .single();

  if (error || !site) {
    throw new AppError(404, 'NOT_FOUND', 'Site not found');
  }

  const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  // Parallel queries for detail data
  const [checksResult, incidentsResult, totalResult, upResult, latestCheckResult] =
    await Promise.all([
      // Last 24h checks
      supabaseAdmin
        .from('uptime_checks')
        .select('*')
        .eq('site_id', siteId)
        .gte('checked_at', twentyFourHoursAgo)
        .order('checked_at', { ascending: false }),
      // Open incidents
      supabaseAdmin
        .from('incidents')
        .select('*')
        .eq('site_id', siteId)
        .eq('status', 'open')
        .order('started_at', { ascending: false }),
      // 30d total checks
      supabaseAdmin
        .from('uptime_checks')
        .select('*', { count: 'exact', head: true })
        .eq('site_id', siteId)
        .gte('checked_at', thirtyDaysAgo),
      // 30d up checks
      supabaseAdmin
        .from('uptime_checks')
        .select('*', { count: 'exact', head: true })
        .eq('site_id', siteId)
        .eq('status', 'up')
        .gte('checked_at', thirtyDaysAgo),
      // Latest check for response time
      supabaseAdmin
        .from('uptime_checks')
        .select('response_time_ms')
        .eq('site_id', siteId)
        .order('checked_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

  const totalChecks30d = totalResult.count ?? 0;
  const upChecks30d = upResult.count ?? 0;
  const uptimePercentage30d =
    totalChecks30d > 0 ? Math.round((upChecks30d / totalChecks30d) * 1000) / 10 : null;

  // Also compute 7-day uptime for the card-level stat
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const { count: total7d } = await supabaseAdmin
    .from('uptime_checks')
    .select('*', { count: 'exact', head: true })
    .eq('site_id', siteId)
    .gte('checked_at', sevenDaysAgo);
  const { count: up7d } = await supabaseAdmin
    .from('uptime_checks')
    .select('*', { count: 'exact', head: true })
    .eq('site_id', siteId)
    .eq('status', 'up')
    .gte('checked_at', sevenDaysAgo);

  const uptimePercentage =
    (total7d ?? 0) > 0 ? Math.round(((up7d ?? 0) / (total7d ?? 0)) * 1000) / 10 : null;

  const recentChecks: UptimeCheck[] = (checksResult.data ?? []).map((c) => ({
    id: c.id,
    siteId: c.site_id,
    status: c.status,
    responseTimeMs: c.response_time_ms,
    statusCode: c.status_code,
    errorMessage: c.error_message,
    checkedAt: c.checked_at,
  }));

  const openIncidents: Incident[] = (incidentsResult.data ?? []).map((i) => ({
    id: i.id,
    siteId: i.site_id,
    status: IncidentStatus.Open,
    description: i.cause || '',
    startedAt: new Date(i.started_at),
    resolvedAt: i.resolved_at ? new Date(i.resolved_at) : undefined,
  }));

  return {
    id: site.id,
    organizationId: site.organization_id,
    name: site.name,
    url: site.url,
    isActive: site.is_active,
    uptimeEnabled: site.uptime_enabled,
    analyticsEnabled: site.analytics_enabled,
    checkIntervalSeconds: site.check_interval_seconds,
    lastStatus: site.last_status,
    lastCheckedAt: site.last_checked_at,
    createdAt: site.created_at,
    updatedAt: site.updated_at,
    uptimePercentage,
    responseTimeMs: latestCheckResult.data?.response_time_ms ?? null,
    recentChecks,
    openIncidents,
    uptimePercentage30d,
  };
}

/**
 * Updates a site. If checkIntervalSeconds changed, reschedules the BullMQ repeatable job.
 */
export async function updateSite(
  siteId: string,
  orgId: string,
  data: UpdateSiteInput
): Promise<Record<string, unknown>> {
  // Get current site to compare interval
  const { data: currentSite } = await supabaseAdmin
    .from('sites')
    .select('check_interval_seconds')
    .eq('id', siteId)
    .eq('organization_id', orgId)
    .single();

  if (!currentSite) {
    throw new AppError(404, 'NOT_FOUND', 'Site not found');
  }

  // Build update payload (snake_case for DB)
  const updatePayload: Record<string, unknown> = {};
  if (data.name !== undefined) updatePayload.name = data.name;
  if (data.url !== undefined) updatePayload.url = data.url;
  if (data.checkIntervalSeconds !== undefined)
    updatePayload.check_interval_seconds = data.checkIntervalSeconds;
  if (data.uptimeEnabled !== undefined) updatePayload.uptime_enabled = data.uptimeEnabled;
  if (data.analyticsEnabled !== undefined) updatePayload.analytics_enabled = data.analyticsEnabled;

  const { data: site, error } = await supabaseAdmin
    .from('sites')
    .update(updatePayload)
    .eq('id', siteId)
    .eq('organization_id', orgId)
    .select('*')
    .single();

  if (error || !site) {
    throw new AppError(500, 'INTERNAL_SERVER_ERROR', `Failed to update site: ${error?.message}`);
  }

  // Publish updated event if interval changed (or active/uptime_enabled status changed)
  if (
    data.checkIntervalSeconds !== undefined &&
    data.checkIntervalSeconds !== currentSite.check_interval_seconds
  ) {
    redisPublisher.publish('site:updated', JSON.stringify({
      id: site.id,
      check_interval_seconds: site.check_interval_seconds,
      is_active: site.is_active,
      uptime_enabled: site.uptime_enabled
    })).catch((err) => console.error('Failed to publish site:updated event:', err));
  }

  return site;
}

/**
 * Deletes a site. CASCADE removes checks and incidents in DB.
 * Also removes the BullMQ repeatable job and invalidates usage cache.
 */
export async function deleteSite(siteId: string, orgId: string): Promise<void> {
  // Verify the site belongs to the org
  const { data: site, error: findError } = await supabaseAdmin
    .from('sites')
    .select('id')
    .eq('id', siteId)
    .eq('organization_id', orgId)
    .single();

  if (findError || !site) {
    throw new AppError(404, 'NOT_FOUND', 'Site not found');
  }

  const { error } = await supabaseAdmin
    .from('sites')
    .delete()
    .eq('id', siteId);

  if (error) {
    throw new AppError(500, 'INTERNAL_SERVER_ERROR', `Failed to delete site: ${error.message}`);
  }

  // Publish deleted event so monitor service can clean up the repeatable job
  redisPublisher.publish('site:deleted', JSON.stringify({ id: siteId }))
    .catch((err) => console.error('Failed to publish site:deleted event:', err));

  await invalidateUsageCache(orgId);
}

/**
 * Runs an immediate uptime check inline (no queue) and returns the result.
 */
export async function testSite(siteId: string, orgId: string): Promise<UptimeCheck> {
  const { data: site, error } = await supabaseAdmin
    .from('sites')
    .select('url')
    .eq('id', siteId)
    .eq('organization_id', orgId)
    .single();

  if (error || !site) {
    throw new AppError(404, 'NOT_FOUND', 'Site not found');
  }

  // Perform the check inline
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
  const start = Date.now();

  let status: 'up' | 'down' | 'degraded';
  let responseTimeMs: number | null = null;
  let statusCode: number | null = null;
  let errorMessage: string | null = null;

  try {
    const response = await fetch(site.url, {
      method: 'GET',
      signal: controller.signal,
      redirect: 'follow',
      headers: { 'User-Agent': 'LocalPulse-Uptime/1.0' },
    });

    responseTimeMs = Date.now() - start;
    statusCode = response.status;

    if (response.status >= 200 && response.status < 400) {
      status = responseTimeMs > 5000 ? 'degraded' : 'up';
    } else if (response.status >= 500) {
      status = 'down';
    } else {
      status = 'degraded';
    }
  } catch (err) {
    responseTimeMs = Date.now() - start;
    status = 'down';
    const msg = err instanceof Error ? err.message : 'Unknown error';
    errorMessage = msg.includes('abort') ? 'Request timed out (10s)' : msg;
  } finally {
    clearTimeout(timeout);
  }

  // Insert the check record
  const { data: check, error: insertError } = await supabaseAdmin
    .from('uptime_checks')
    .insert({
      site_id: siteId,
      status,
      response_time_ms: responseTimeMs,
      status_code: statusCode,
      error_message: errorMessage,
    })
    .select('*')
    .single();

  if (insertError || !check) {
    throw new AppError(500, 'INTERNAL_SERVER_ERROR', 'Failed to record check result');
  }

  // Update site's last status
  await supabaseAdmin
    .from('sites')
    .update({
      last_status: status,
      last_checked_at: new Date().toISOString(),
    })
    .eq('id', siteId);

  return {
    id: check.id,
    siteId: check.site_id,
    status: check.status,
    responseTimeMs: check.response_time_ms,
    statusCode: check.status_code,
    errorMessage: check.error_message,
    checkedAt: check.checked_at,
  };
}
