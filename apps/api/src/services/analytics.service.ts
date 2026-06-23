import { supabase } from '../lib/supabase';

export type DateRange = '7d' | '30d' | '90d';

export interface DailyStat {
  date: string;
  pageviews: number;
  uniqueVisitors: number;
}

export interface PageStat {
  url: string;
  views: number;
}

export interface RefStat {
  referrer: string;
  views: number;
}

export interface DeviceStat {
  device: string;
  views: number;
}

export interface CountryStat {
  country: string;
  views: number;
}

export interface AnalyticsDashboard {
  totalVisitors: number;
  totalPageviews: number;
  bounceRate: number;
  avgSessionDuration: number;
  dailyData: DailyStat[];
  topPages: PageStat[];
  topReferrers: RefStat[];
  deviceBreakdown: DeviceStat[];
  topCountries: CountryStat[];
}

export const analyticsService = {
  async getDashboardData(siteId: string, dateRange: DateRange): Promise<AnalyticsDashboard> {
    const days = parseInt(dateRange.replace('d', ''), 10);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    const startDateStr = startDate.toISOString().split('T')[0];

    // Fetch daily stats
    const { data: dailyStats, error: dailyError } = await supabase
      .from('analytics_daily_stats')
      .select('*')
      .eq('site_id', siteId)
      .gte('date', startDateStr)
      .order('date', { ascending: true });

    if (dailyError) throw dailyError;

    // Aggregate totals
    let totalVisitors = 0;
    let totalPageviews = 0;
    let totalBounceRate = 0;
    let totalSessionDuration = 0;
    let statCount = 0;

    const formattedDailyData: DailyStat[] = (dailyStats || []).map(stat => {
      totalVisitors += stat.unique_visitors;
      totalPageviews += stat.pageviews;
      totalBounceRate += Number(stat.bounce_rate);
      totalSessionDuration += stat.avg_session_duration_s;
      statCount++;

      return {
        date: stat.date,
        pageviews: stat.pageviews,
        uniqueVisitors: stat.unique_visitors,
      };
    });

    const avgBounceRate = statCount > 0 ? (totalBounceRate / statCount) : 0;
    const avgSessionDuration = statCount > 0 ? (totalSessionDuration / statCount) : 0;

    // Fetch events for top breakdown (expensive, ideally use a materialized view or RPC, but this works for MVP)
    const { data: events, error: eventsError } = await supabase
      .from('analytics_events')
      .select('page_url, referrer, device_type, country')
      .eq('site_id', siteId)
      .gte('created_at', `${startDateStr}T00:00:00Z`);

    if (eventsError) throw eventsError;

    // Manual aggregations for breakdowns
    const pageMap: Record<string, number> = {};
    const refMap: Record<string, number> = {};
    const deviceMap: Record<string, number> = {};
    const countryMap: Record<string, number> = {};

    for (const e of events || []) {
      if (e.page_url) pageMap[e.page_url] = (pageMap[e.page_url] || 0) + 1;
      if (e.referrer) refMap[e.referrer] = (refMap[e.referrer] || 0) + 1;
      if (e.device_type) deviceMap[e.device_type] = (deviceMap[e.device_type] || 0) + 1;
      if (e.country) countryMap[e.country] = (countryMap[e.country] || 0) + 1;
    }

    const sortAndTakeTop = (map: Record<string, number>, keyName: string, take = 5) => {
      return Object.entries(map)
        .sort((a, b) => b[1] - a[1])
        .slice(0, take)
        .map(([key, views]) => ({ [keyName]: key, views } as any));
    };

    return {
      totalVisitors,
      totalPageviews,
      bounceRate: Number(avgBounceRate.toFixed(2)),
      avgSessionDuration: Math.round(avgSessionDuration),
      dailyData: formattedDailyData,
      topPages: sortAndTakeTop(pageMap, 'url', 10),
      topReferrers: sortAndTakeTop(refMap, 'referrer', 10),
      deviceBreakdown: sortAndTakeTop(deviceMap, 'device', 5),
      topCountries: sortAndTakeTop(countryMap, 'country', 5),
    };
  },

  async getRealtimeVisitors(siteId: string): Promise<number> {
    const fiveMinsAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();

    // Just count rows since we might not be able to easily distinct without RPC.
    // However, the instructions say "Count distinct visitor_ids".
    // We can fetch visitor_ids and count distinct in JS for this simple realtime check.
    const { data, error } = await supabase
      .from('analytics_events')
      .select('visitor_id')
      .eq('site_id', siteId)
      .gte('created_at', fiveMinsAgo);

    if (error) {
      console.error('Error fetching realtime visitors:', error);
      return 0;
    }

    const distinctVisitors = new Set(data?.map(e => e.visitor_id));
    return distinctVisitors.size;
  }
};
