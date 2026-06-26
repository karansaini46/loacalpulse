import React from 'react';
import { TrendingUp, TrendingDown, Users, FileText, MousePointerClick, Clock } from 'lucide-react';

interface MetricsBarProps {
  visitors: number;
  pageviews: number;
  bounceRate: number;
  avgDuration: string;
  periodChange: {
    visitors: number;
  };
}

export function MetricsBar({ visitors, pageviews, bounceRate, avgDuration, periodChange }: MetricsBarProps) {
  const isPositiveTrend = periodChange.visitors >= 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {/* Unique Visitors */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-medium text-slate-500 flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-500" />
            Unique Visitors
          </h3>
          <span className={`text-xs font-semibold px-2 py-1 rounded-full flex items-center gap-1 ${isPositiveTrend ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
            {isPositiveTrend ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {Math.abs(periodChange.visitors)}%
          </span>
        </div>
        <p className="text-3xl font-bold text-slate-900">{visitors.toLocaleString()}</p>
        <p className="text-xs text-slate-400 mt-2">vs last period</p>
      </div>

      {/* Total Pageviews */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-medium text-slate-500 flex items-center gap-2">
            <FileText className="w-4 h-4 text-indigo-500" />
            Total Pageviews
          </h3>
        </div>
        <p className="text-3xl font-bold text-slate-900">{pageviews.toLocaleString()}</p>
        <p className="text-xs text-slate-400 mt-2">In selected period</p>
      </div>

      {/* Bounce Rate */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-medium text-slate-500 flex items-center gap-2">
            <MousePointerClick className="w-4 h-4 text-indigo-500" />
            Bounce Rate
          </h3>
        </div>
        {/* Bounce rate lower is better, color accordingly. Hardcoded a good vs bad threshold for aesthetics */}
        <p className={`text-3xl font-bold ${bounceRate < 50 ? 'text-green-600' : bounceRate > 70 ? 'text-red-600' : 'text-slate-900'}`}>
          {bounceRate}%
        </p>
        <p className="text-xs text-slate-400 mt-2">Average bounce rate</p>
      </div>

      {/* Avg Duration */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-medium text-slate-500 flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-500" />
            Avg Duration
          </h3>
        </div>
        <p className="text-3xl font-bold text-slate-900">{avgDuration}</p>
        <p className="text-xs text-slate-400 mt-2">Average session duration</p>
      </div>
    </div>
  );
}
