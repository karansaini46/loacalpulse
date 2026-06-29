export type SiteStatus = 'UP' | 'DOWN' | 'DEGRADED';

export interface Incident {
  id: string;
  siteId: string;
  status: 'RESOLVED' | 'ONGOING';
  startedAt: string; // ISO date string
  resolvedAt?: string; // ISO date string
  durationSeconds?: number;
  cause: string;
}

export interface UptimeDailyStats {
  date: string; // YYYY-MM-DD
  uptimePercent: number;
  hadIncident: boolean;
}

export interface ResponseTimeCheck {
  checkedAt: string; // ISO date string
  responseTimeMs: number;
  status: SiteStatus;
}

export interface UptimeStatsProps {
  uptimePercent7d: number;
  uptimePercent30d: number;
  uptimePercent90d: number;
  avgResponseTime: number;
  totalIncidents: number;
  longestIncidentSeconds: number;
}
