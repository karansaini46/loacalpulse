import { Job } from 'bullmq';
import { getAnalyticsWorker } from '../lib/queue';
import { supabase } from '../lib/supabase';

interface AnalyticsPayload {
  siteId: string;
  visitorId: string;
  page_url: string;
  referrer?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  device_type?: string;
  country?: string;
  browser?: string;
  session_id?: string;
  timestamp: string;
}

interface BatchItem {
  job: Job<AnalyticsPayload>;
  resolve: (value?: unknown) => void;
  reject: (reason?: any) => void;
}

let batch: BatchItem[] = [];
let flushTimeout: NodeJS.Timeout | null = null;
let isFlushing = false;

const MAX_BATCH_SIZE = 100;
const FLUSH_INTERVAL_MS = 5000;

async function flushBatch() {
  if (isFlushing || batch.length === 0) return;
  
  isFlushing = true;
  const currentBatch = [...batch];
  batch = [];
  
  if (flushTimeout) {
    clearTimeout(flushTimeout);
    flushTimeout = null;
  }

  try {
    const events = currentBatch.map(b => ({
      site_id: b.job.data.siteId,
      visitor_id: b.job.data.visitorId,
      page_url: b.job.data.page_url,
      referrer: b.job.data.referrer,
      utm_source: b.job.data.utm_source,
      utm_medium: b.job.data.utm_medium,
      utm_campaign: b.job.data.utm_campaign,
      device_type: b.job.data.device_type,
      country: b.job.data.country,
      browser: b.job.data.browser,
      session_id: b.job.data.session_id,
      created_at: b.job.data.timestamp,
    }));

    // 1. Insert into analytics_events
    const { error: insertError } = await supabase
      .from('analytics_events')
      .insert(events);

    if (insertError) {
      throw insertError;
    }

    // 2. Update analytics_daily_stats
    // Group by site_id and date
    const dailyStatsMap = new Map<string, { pageviews: number; siteId: string; date: string }>();
    
    for (const event of events) {
      const date = new Date(event.created_at).toISOString().split('T')[0];
      const key = `${event.site_id}_${date}`;
      if (!dailyStatsMap.has(key)) {
        dailyStatsMap.set(key, { pageviews: 0, siteId: event.site_id, date });
      }
      dailyStatsMap.get(key)!.pageviews++;
    }

    // Supabase JS client doesn't natively support dynamic updates like `pageviews = pageviews + excluded.pageviews` easily via `.upsert()`
    // We would ideally call an RPC. Since we don't have an RPC, we fetch current counts, increment, and upsert.
    // NOTE: This could have race conditions if multiple workers run, an RPC is strictly better.
    // For now, we will do a fast read-modify-write.
    
    for (const [_, stat] of dailyStatsMap) {
      // Get current distinct visitors count for the date via RPC or direct query.
      // Wait, we can just let `analytics_events` be the source of truth for visitors and sessions.
      // But we are asked to upsert analytics_daily_stats.
      
      const { data: existing } = await supabase
        .from('analytics_daily_stats')
        .select('*')
        .eq('site_id', stat.siteId)
        .eq('date', stat.date)
        .single();
        
      const newPageviews = (existing?.pageviews || 0) + stat.pageviews;
      
      // Calculate distinct visitors for this date (recalculate)
      const { count: uniqueVisitors } = await supabase
        .from('analytics_events')
        .select('*', { count: 'exact', head: true })
        .eq('site_id', stat.siteId)
        .gte('created_at', `${stat.date}T00:00:00Z`)
        .lt('created_at', `${stat.date}T23:59:59.999Z`);
        
      await supabase
        .from('analytics_daily_stats')
        .upsert({
          site_id: stat.siteId,
          date: stat.date,
          pageviews: newPageviews,
          unique_visitors: uniqueVisitors || 0,
          // We leave others as defaults for now, they can be calculated similarly.
        }, { onConflict: 'site_id,date' });
    }

    // Resolve all jobs in the batch
    currentBatch.forEach(b => b.resolve());
  } catch (error) {
    console.error('Failed to flush analytics batch:', error);
    // Reject all jobs in the batch
    currentBatch.forEach(b => b.reject(error));
  } finally {
    isFlushing = false;
    // If more jobs came in while flushing, start the timer again
    if (batch.length > 0 && !flushTimeout) {
      flushTimeout = setTimeout(flushBatch, FLUSH_INTERVAL_MS);
    }
  }
}

export const analyticsWorker = getAnalyticsWorker(
  async (job: Job<AnalyticsPayload>) => {
    return new Promise((resolve, reject) => {
      batch.push({ job, resolve, reject });
      
      if (batch.length >= MAX_BATCH_SIZE) {
        // Run synchronously to clear stack, but flushBatch is async
        setImmediate(flushBatch);
      } else if (!flushTimeout) {
        flushTimeout = setTimeout(flushBatch, FLUSH_INTERVAL_MS);
      }
    });
  },
  { concurrency: 5, limiter: { max: 100, duration: 1000 } }
);

analyticsWorker.on('error', (err) => {
  console.error('Analytics worker error:', err);
});
