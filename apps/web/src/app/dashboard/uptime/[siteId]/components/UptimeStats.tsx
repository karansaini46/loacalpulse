import React from 'react';
import { UptimeStatsProps } from '@/types/uptime';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';

export default function UptimeStats({
  uptimePercent30d,
  uptimePercent90d,
  avgResponseTime,
  totalIncidents,
  longestIncidentSeconds,
}: UptimeStatsProps) {
  // Format duration helper
  const formatDuration = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    if (m < 60) return `${m}m ${s}s`;
    const h = Math.floor(m / 60);
    const remainingM = m % 60;
    return `${h}h ${remainingM}m`;
  };

  const uptimeDiff = uptimePercent30d - uptimePercent90d;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {/* Uptime Card */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col justify-between">
        <div className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">30-Day Uptime</div>
        <div className="flex items-baseline gap-2">
          <div className="text-3xl font-bold text-gray-900 dark:text-white">
            {uptimePercent30d.toFixed(1)}%
          </div>
          <div className={`flex items-center text-sm font-medium ${uptimeDiff > 0 ? 'text-emerald-500' : uptimeDiff < 0 ? 'text-red-500' : 'text-gray-500'}`}>
            {uptimeDiff > 0 ? <ArrowUpRight className="w-4 h-4 mr-1" /> : uptimeDiff < 0 ? <ArrowDownRight className="w-4 h-4 mr-1" /> : <Minus className="w-4 h-4 mr-1" />}
            {Math.abs(uptimeDiff).toFixed(1)}% vs 90d
          </div>
        </div>
      </div>

      {/* Avg Response Time Card */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col justify-between">
        <div className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Avg Response Time</div>
        <div className="flex items-baseline gap-2">
          <div className="text-3xl font-bold text-gray-900 dark:text-white">
            {avgResponseTime}ms
          </div>
          <div className="flex items-center text-sm font-medium text-emerald-500">
            <ArrowDownRight className="w-4 h-4 mr-1" />
            12ms vs 90d
          </div>
        </div>
      </div>

      {/* Incidents Card */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col justify-between">
        <div className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Total Incidents</div>
        <div className="flex items-baseline gap-2">
          <div className="text-3xl font-bold text-gray-900 dark:text-white">
            {totalIncidents}
          </div>
          <div className="flex items-center text-sm font-medium text-red-500">
            <ArrowUpRight className="w-4 h-4 mr-1" />
            +1 vs 90d
          </div>
        </div>
      </div>

      {/* Longest Incident Card */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col justify-between">
        <div className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Longest Incident</div>
        <div className="flex items-baseline gap-2">
          <div className="text-3xl font-bold text-gray-900 dark:text-white">
            {formatDuration(longestIncidentSeconds)}
          </div>
          <div className="flex items-center text-sm font-medium text-emerald-500">
            <ArrowDownRight className="w-4 h-4 mr-1" />
            Improved
          </div>
        </div>
      </div>
    </div>
  );
}
