'use client';

import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceArea
} from 'recharts';

export interface RankHistoryData {
  date: string;
  position: number | null;
}

interface RankHistoryChartProps {
  data: RankHistoryData[];
  keyword: string;
}

const yAxisTicks = [1, 10, 20, 50, 100];

const formatYAxisTick = (value: number) => {
  if (value === 1) return 'Pos. 1';
  if (value === 10) return 'Top 10';
  if (value === 20) return 'Top 20';
  if (value === 50) return 'Top 50';
  if (value === 100) return 'Top 100';
  return value.toString();
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const position = payload[0].value;
    const date = new Date(label);
    const formattedDate = date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
    
    return (
      <div className="bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 rounded-lg shadow-md text-sm">
        <p className="font-medium text-gray-900 dark:text-gray-100">
          {formattedDate} — Position #{position}
        </p>
      </div>
    );
  }
  return null;
};

export const RankHistoryChart: React.FC<RankHistoryChartProps> = ({ data, keyword }) => {
  const hasData = data && data.length > 0 && data.some(d => d.position !== null);

  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center h-[300px] bg-gray-50 dark:bg-gray-900/50 rounded-lg border border-dashed border-gray-300 dark:border-gray-700">
        <p className="text-gray-500 dark:text-gray-400 font-medium">First check pending</p>
        <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Waiting for initial rank data for "{keyword}"</p>
      </div>
    );
  }

  return (
    <div className="w-full h-[300px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{
            top: 20,
            right: 30,
            left: 20,
            bottom: 10,
          }}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#374151" opacity={0.2} />
          <XAxis 
            dataKey="date" 
            tickFormatter={(tick) => new Date(tick).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            tick={{ fill: '#6B7280', fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            dy={10}
          />
          <YAxis 
            domain={[100, 1]} 
            ticks={yAxisTicks}
            tickFormatter={formatYAxisTick}
            tick={{ fill: '#6B7280', fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            dx={-10}
            reversed // Ensure domain works as expected and visual respects reversed visually
          />
          <Tooltip content={<CustomTooltip />} />
          
          {/* Top 10 zone (shaded green) */}
          <ReferenceArea y1={10} y2={1} fill="#10B981" fillOpacity={0.1} />
          
          {/* Page 2 zone (shaded amber) */}
          <ReferenceArea y1={20} y2={11} fill="#F59E0B" fillOpacity={0.1} />

          <Line
            type="monotone"
            dataKey="position"
            stroke="#6366F1"
            strokeWidth={2}
            dot={{ r: 4, fill: '#6366F1', strokeWidth: 0 }}
            activeDot={{ r: 6, strokeWidth: 0 }}
            connectNulls={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
