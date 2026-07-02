'use client';

import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell
} from 'recharts';

export interface PositionDistributionProps {
  distribution: {
    top3: number;
    top10: number; // Represents 4-10
    page2: number; // Represents 11-20
    beyond: number; // Represents 21+
  };
}

export const PositionDistribution: React.FC<PositionDistributionProps> = ({ distribution }) => {
  const data = [
    { name: 'Top 3', value: distribution.top3, color: '#10B981' }, // emerald-500
    { name: '4-10', value: distribution.top10, color: '#6366F1' }, // indigo-500
    { name: '11-20', value: distribution.page2, color: '#F59E0B' }, // amber-500
    { name: '21+', value: distribution.beyond, color: '#64748B' }, // slate-500
  ];

  const total = Object.values(distribution).reduce((a, b) => a + b, 0);

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white dark:bg-gray-800 p-2 border border-gray-200 dark:border-gray-700 rounded shadow-sm text-sm">
          <p className="font-medium text-gray-900 dark:text-gray-100">{data.name}</p>
          <p className="text-gray-600 dark:text-gray-400">{data.value} keywords</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Position Distribution</h3>
      
      <div className="grid grid-cols-4 gap-4 mb-6">
        {data.map((item, index) => (
          <div key={index} className="flex flex-col">
            <span className="text-xs text-gray-500 dark:text-gray-400 font-medium uppercase tracking-wider">{item.name}</span>
            <span className="text-2xl font-bold text-gray-900 dark:text-white" style={{ color: item.color }}>
              {item.value}
            </span>
          </div>
        ))}
      </div>

      <div className="w-full h-[200px]">
        {total > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <XAxis 
                dataKey="name" 
                tickLine={false} 
                axisLine={false}
                tick={{ fill: '#6B7280', fontSize: 12 }} 
                dy={10}
              />
              <YAxis 
                tickLine={false} 
                axisLine={false}
                tick={{ fill: '#6B7280', fontSize: 12 }} 
              />
              <Tooltip cursor={{ fill: 'rgba(0,0,0,0.05)' }} content={<CustomTooltip />} />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex items-center justify-center h-full bg-gray-50 dark:bg-gray-800/50 rounded-lg">
            <span className="text-sm text-gray-500 dark:text-gray-400">No data available</span>
          </div>
        )}
      </div>
    </div>
  );
};
