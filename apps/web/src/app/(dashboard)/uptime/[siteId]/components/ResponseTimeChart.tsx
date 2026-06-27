'use client';

import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  CartesianGrid,
} from 'recharts';
import { ResponseTimeCheck } from '@/types/uptime';

interface ResponseTimeChartProps {
  checks: ResponseTimeCheck[];
}

export default function ResponseTimeChart({ checks }: ResponseTimeChartProps) {
  const formatXAxis = (tickItem: string) => {
    const d = new Date(tickItem);
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const date = new Date(label);
      const timeStr = date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      return (
        <div className="bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 shadow-md rounded text-sm text-gray-800 dark:text-gray-200">
          <p className="font-semibold mb-1">{timeStr}</p>
          <p className="text-emerald-500 font-medium">
            {payload[0].value}ms
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-100 dark:border-gray-700 shadow-sm">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Response Time (24h)</h3>
      <div style={{ width: '100%', height: 250 }}>
        <ResponsiveContainer>
          <LineChart data={checks} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" className="dark:stroke-gray-700" />
            <XAxis
              dataKey="checkedAt"
              tickFormatter={formatXAxis}
              tickLine={false}
              axisLine={false}
              minTickGap={30}
              tick={{ fontSize: 12, fill: '#6B7280' }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 12, fill: '#6B7280' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine y={5000} stroke="#EF4444" strokeDasharray="3 3" label={{ position: 'top', value: 'Slow threshold', fill: '#EF4444', fontSize: 12 }} />
            <Line
              type="monotone"
              dataKey="responseTimeMs"
              stroke="#10B981"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 6, fill: '#10B981', stroke: '#fff', strokeWidth: 2 }}
              isAnimationActive={true}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
