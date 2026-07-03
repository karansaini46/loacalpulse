import React, { Suspense } from 'react';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import UptimeStats from './components/UptimeStats';
import UptimeBar from './components/UptimeBar';
import ResponseTimeChart from './components/ResponseTimeChart';
import LiveStatus from './components/LiveStatus';
import IncidentTable from './components/IncidentTable';
import { Incident, ResponseTimeCheck, UptimeDailyStats, SiteStatus } from '@/types/uptime';

// Mock Data Fetchers
async function getSiteDetails(siteId: string) {
  await new Promise(resolve => setTimeout(resolve, 500));
  return {
    id: siteId,
    name: 'Production API',
    url: 'https://api.localpulse.io',
    initialStatus: 'UP' as SiteStatus,
  };
}

async function getStats() {
  await new Promise(resolve => setTimeout(resolve, 600));
  return {
    uptimePercent7d: 99.9,
    uptimePercent30d: 99.8,
    uptimePercent90d: 99.5,
    avgResponseTime: 142,
    totalIncidents: 3,
    longestIncidentSeconds: 2 * 3600 + 14 * 60, // 2h 14m
  };
}

async function getDailyData(): Promise<UptimeDailyStats[]> {
  await new Promise(resolve => setTimeout(resolve, 700));
  const data: UptimeDailyStats[] = [];
  const now = new Date();
  for (let i = 89; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(now.getDate() - i);
    
    // Simulate some incidents
    const hasIncident = i === 12 || i === 45 || i === 70;
    let uptime = 100;
    if (hasIncident) uptime = 92 + Math.random() * 6; // 92-98%
    else if (Math.random() > 0.9) uptime = 98 + Math.random() * 2; // small blips
    
    data.push({
      date: date.toISOString().split('T')[0],
      uptimePercent: uptime,
      hadIncident: hasIncident,
    });
  }
  return data;
}

async function getResponseChecks(): Promise<ResponseTimeCheck[]> {
  await new Promise(resolve => setTimeout(resolve, 600));
  const checks: ResponseTimeCheck[] = [];
  const now = new Date();
  for (let i = 24; i >= 0; i--) {
    const date = new Date(now);
    date.setHours(now.getHours() - i);
    
    // Some random spikes
    let rt = 100 + Math.random() * 80;
    if (i === 5 || i === 18) rt += 4500; // near threshold
    
    checks.push({
      checkedAt: date.toISOString(),
      responseTimeMs: Math.round(rt),
      status: 'UP',
    });
  }
  return checks;
}

async function getIncidents(): Promise<Incident[]> {
  await new Promise(resolve => setTimeout(resolve, 800));
  return [
    {
      id: 'inc-1',
      siteId: 'site-1',
      status: 'RESOLVED',
      startedAt: new Date(Date.now() - 12 * 24 * 3600 * 1000).toISOString(),
      resolvedAt: new Date(Date.now() - 12 * 24 * 3600 * 1000 + 45 * 60000).toISOString(),
      durationSeconds: 45 * 60,
      cause: 'Database connection timeout during routine maintenance window. The primary node failed to failover successfully causing a temporary blip.',
    },
    {
      id: 'inc-2',
      siteId: 'site-1',
      status: 'RESOLVED',
      startedAt: new Date(Date.now() - 45 * 24 * 3600 * 1000).toISOString(),
      resolvedAt: new Date(Date.now() - 45 * 24 * 3600 * 1000 + 8040000).toISOString(),
      durationSeconds: 2 * 3600 + 14 * 60,
      cause: 'DDoS attack targeting the API gateway resulting in elevated response times and 5xx errors.',
    }
  ];
}

// Skeletons
const StatsSkeleton = () => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
    {[1, 2, 3, 4].map(i => (
      <div key={i} className="bg-white dark:bg-gray-800 rounded-xl p-6 h-32 animate-pulse border border-gray-100 dark:border-gray-700">
        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mb-4"></div>
        <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
      </div>
    ))}
  </div>
);

const ChartSkeleton = () => (
  <div className="bg-white dark:bg-gray-800 rounded-xl p-6 h-64 animate-pulse border border-gray-100 dark:border-gray-700">
    <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mb-6"></div>
    <div className="h-40 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
  </div>
);

const TableSkeleton = () => (
  <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden h-64 animate-pulse">
    <div className="h-16 bg-gray-200 dark:bg-gray-700 border-b border-gray-100 dark:border-gray-700"></div>
    <div className="p-6 space-y-4">
      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-5/6"></div>
      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
    </div>
  </div>
);

// Server Components for Data Fetching
async function StatsSection() {
  const stats = await getStats();
  return <UptimeStats {...stats} />;
}

async function ChartsSection() {
  const [dailyData, checks] = await Promise.all([getDailyData(), getResponseChecks()]);
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
      <UptimeBar dailyData={dailyData} />
      <ResponseTimeChart checks={checks} />
    </div>
  );
}

async function IncidentSection() {
  const incidents = await getIncidents();
  return <IncidentTable incidents={incidents} />;
}

export default async function UptimeDashboard({ params }: { params: { siteId: string } }) {
  const siteDetails = await getSiteDetails(params.siteId);

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-8">
      {/* Header */}
      <div className="mb-8">
        <Link 
          href="/dashboard" 
          className="inline-flex items-center text-sm text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white mb-4 transition-colors"
        >
          <ChevronLeft className="w-4 h-4 mr-1" />
          All Sites
        </Link>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              {siteDetails.name}
            </h1>
            <a href={siteDetails.url} target="_blank" rel="noreferrer" className="text-sm text-blue-500 hover:underline">
              {siteDetails.url}
            </a>
          </div>
          <LiveStatus siteId={params.siteId} initialStatus={siteDetails.initialStatus} />
        </div>
      </div>

      <Suspense fallback={<StatsSkeleton />}>
        <StatsSection />
      </Suspense>

      <Suspense fallback={
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <ChartSkeleton />
          <ChartSkeleton />
        </div>
      }>
        <ChartsSection />
      </Suspense>

      <Suspense fallback={<TableSkeleton />}>
        <IncidentSection />
      </Suspense>
    </div>
  );
}
