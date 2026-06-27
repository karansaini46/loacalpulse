'use client';

import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { UptimeDailyStats } from '@/types/uptime';

interface UptimeBarProps {
  dailyData: UptimeDailyStats[];
}

export default function UptimeBar({ dailyData }: UptimeBarProps) {
  // Format the date for tooltip e.g. "Tuesday Jan 7"
  const formatTooltipDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
  };

  // Format date for x-axis e.g. "Jan"
  const formatXAxisDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short' });
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload as UptimeDailyStats;
      const incidentText = data.hadIncident ? '1 incident' : 'No incidents';
      return (
        <div className="bg-white dark:bg-gray-800 p-2 border border-gray-200 dark:border-gray-700 shadow-md rounded text-sm text-gray-800 dark:text-gray-200">
          <p className="font-semibold">{formatTooltipDate(data.date)}</p>
          <p>
            {data.uptimePercent.toFixed(1)}% uptime, {incidentText}
          </p>
        </div>
      );
    }
    return null;
  };

  const getBarColor = (uptimePercent: number) => {
    if (uptimePercent === 100) return '#10B981'; // emerald-500
    if (uptimePercent > 95) return '#F59E0B'; // amber-500
    return '#EF4444'; // red-500
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-100 dark:border-gray-700 shadow-sm">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">90-Day Uptime History</h3>
      <div style={{ width: '100%', height: 80 }}>
        <ResponsiveContainer>
          <BarChart
            data={dailyData}
            margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
            barGap={1}
          >
            <XAxis
              dataKey="date"
              tickFormatter={formatXAxisDate}
              tickLine={false}
              axisLine={false}
              interval={29} // roughly every month (for 90 days, ~3 ticks)
              tick={{ fontSize: 12, fill: '#6B7280' }}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(107, 114, 128, 0.1)' }} />
            <Bar dataKey="uptimePercent" isAnimationActive={false}>
              {dailyData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={getBarColor(entry.uptimePercent)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
