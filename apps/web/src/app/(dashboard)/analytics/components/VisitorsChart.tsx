import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

interface VisitorsChartProps {
  data: Array<{
    date: string;
    visitors: number;
    pageviews: number;
  }>;
}

export function VisitorsChart({ data }: VisitorsChartProps) {
  // Format date for tooltip and axis
  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(d);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
      <h3 className="text-lg font-semibold text-slate-900 mb-6">Visitors & Pageviews</h3>
      
      <div className="h-[280px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorVisitors" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
            <XAxis 
              dataKey="date" 
              tickFormatter={formatDate}
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#64748b', fontSize: 12 }}
              dy={10}
            />
            <YAxis 
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#64748b', fontSize: 12 }}
            />
            <Tooltip
              content={({ active, payload, label }) => {
                if (active && payload && payload.length) {
                  return (
                    <div className="bg-white border border-slate-200 shadow-lg rounded-lg p-3">
                      <p className="text-sm font-medium text-slate-900 mb-2">{formatDate(label as string)}</p>
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-indigo-500"></div>
                          <p className="text-sm text-slate-600">
                            Visitors: <span className="font-semibold text-slate-900">{payload[0].value}</span>
                          </p>
                        </div>
                        {payload[1] && (
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-slate-400"></div>
                            <p className="text-sm text-slate-600">
                              Pageviews: <span className="font-semibold text-slate-900">{payload[1].value}</span>
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Area
              type="monotone"
              dataKey="pageviews"
              stroke="#94a3b8"
              strokeDasharray="5 5"
              fillOpacity={0}
              strokeWidth={2}
              activeDot={{ r: 4, fill: '#94a3b8', strokeWidth: 0 }}
            />
            <Area
              type="monotone"
              dataKey="visitors"
              stroke="#6366f1"
              fill="url(#colorVisitors)"
              strokeWidth={2}
              activeDot={{ r: 6, fill: '#6366f1', stroke: '#fff', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
