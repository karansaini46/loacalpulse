import { supabaseAdmin } from '../lib/supabase';
import { incidentService } from '../services/incident.service';

export interface UptimeCheckResult {
  status: 'up' | 'down' | 'degraded';
  responseTimeMs: number | null;
  statusCode: number | null;
  errorMessage: string | null;
}

export async function runSiteCheck(siteId: string): Promise<UptimeCheckResult> {
  // Fetch site from DB (including is_active and uptime_enabled)
  const { data: site, error } = await supabaseAdmin
    .from('sites')
    .select('url, is_active, uptime_enabled')
    .eq('id', siteId)
    .single();

  if (error || !site) {
    throw new Error(`Site ${siteId} not found or db error: ${error?.message}`);
  }

  if (!site.is_active || !site.uptime_enabled) {
    throw new Error(`Site ${siteId} is inactive or uptime checking is disabled`);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

  const startTime = performance.now();
  let status: UptimeCheckResult['status'] = 'down';
  let responseTimeMs: number | null = null;
  let statusCode: number | null = null;
  let errorMessage: string | null = null;

  try {
    const response = await fetch(site.url, {
      method: 'GET',
      signal: controller.signal,
      redirect: 'follow', // max 5 redirects is usually handled by the runtime, fetch handles up to 20 by default in node
      headers: { 'User-Agent': 'LocalPulse/1.0' },
    });

    const endTime = performance.now();
    responseTimeMs = Math.round(endTime - startTime);
    statusCode = response.status;

    if (response.ok) {
      status = responseTimeMs < 5000 ? 'up' : 'degraded';
    } else {
      status = 'down';
      errorMessage = `HTTP ${statusCode}`;
    }
  } catch (err: unknown) {
    const endTime = performance.now();
    responseTimeMs = Math.round(endTime - startTime);
    status = 'down';
    const msg = err instanceof Error ? err.message : 'Unknown error';
    
    // Distinguish timeout from other connection errors
    if (msg.includes('abort') || msg.includes('timeout')) {
      errorMessage = 'Request timed out (10s)';
    } else {
      errorMessage = msg;
    }
    // If it took longer than 10s and threw, we don't necessarily want to record a wildly inaccurate response time
    if (responseTimeMs > 10000) {
      responseTimeMs = null;
    }
  } finally {
    clearTimeout(timeoutId);
  }

  // Insert into uptime_checks table
  await supabaseAdmin.from('uptime_checks').insert({
    site_id: siteId,
    status,
    response_time_ms: responseTimeMs,
    status_code: statusCode,
    error_message: errorMessage,
  });

  // Update sites.last_status + last_checked_at
  await supabaseAdmin
    .from('sites')
    .update({
      last_status: status,
      last_checked_at: new Date().toISOString(),
    })
    .eq('id', siteId);

  // FLAP PROTECTION:
  // Before opening an incident, check the last 2 results from uptime_checks.
  // Only open if both are DOWN (prevents false alarms from transient errors)
  if (status === 'down') {
    const { data: recentChecks } = await supabaseAdmin
      .from('uptime_checks')
      .select('status')
      .eq('site_id', siteId)
      .order('checked_at', { ascending: false })
      .limit(2);

    // If we have at least 2 checks and both are down
    if (recentChecks && recentChecks.length === 2) {
      if (recentChecks[0].status === 'down' && recentChecks[1].status === 'down') {
        await incidentService.evaluate(siteId, 'down', errorMessage);
      }
    }
    // Note: if there is only 1 check, we do not open an incident immediately.
    // It will open on the second consecutive failure.
  } else if (status === 'up') {
    // If it's UP, we always evaluate to resolve any potentially open incidents
    await incidentService.evaluate(siteId, 'up');
  }

  return {
    status,
    responseTimeMs,
    statusCode,
    errorMessage,
  };
}
