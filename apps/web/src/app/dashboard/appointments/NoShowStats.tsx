"use client";

import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart
} from 'recharts';
import { TrendingUp, TrendingDown, DollarSign, CalendarX, Activity, Settings2 } from 'lucide-react';

interface TrendData {
  date: string;
  noShows: number;
  total: number;
  rate: number;
}

interface ServiceData {
  service: string;
  total: number;
  noShows: number;
  rate: number;
}

interface AnalyticsData {
  noShowRate: number;
  totalAppointments: number;
  noShows: number;
  revenueImpact: number;
  trend: TrendData[];
  byService: ServiceData[];
}

export function NoShowStats() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState(30);
  const [avgRevenue, setAvgRevenue] = useState(50);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res: any = await api.get(`/appointments/analytics?period=${period}d&avgRevenue=${avgRevenue}`);
        setData(res.data);
      } catch (err: unknown) {
        console.error('Failed to fetch no-show analytics', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [period, avgRevenue]);

  if (loading && !data) {
    return <div className="animate-pulse bg-gray-100 rounded-xl h-64 w-full"></div>;
  }

  if (!data) return null;

  const bestService = [...data.byService].sort((a, b) => a.rate - b.rate)[0];
  const worstService = [...data.byService].sort((a, b) => b.rate - a.rate)[0];

  const trendDirection = data.trend.length >= 2 
    ? (data.trend[data.trend.length - 1].rate > data.trend[0].rate ? 'up' : 'down')
    : 'flat';

  return (
    <div className="space-y-6">
      
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-gray-900">No-Show Analytics</h2>
          <p className="text-sm text-gray-500">Track missed appointments and revenue impact.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <select 
            value={period}
            onChange={(e) => setPeriod(Number(e.target.value))}
            className="text-sm border-gray-200 rounded-lg focus:ring-blue-500 focus:border-blue-500"
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
          
          <button 
            onClick={() => setShowSettings(!showSettings)}
            className={`p-2 rounded-lg border transition-colors ${showSettings ? 'bg-blue-50 border-blue-200 text-blue-600' : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'}`}
          >
            <Settings2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Settings Panel */}
      {showSettings && (
        <div className="p-4 bg-blue-50/50 border border-blue-100 rounded-xl animate-in fade-in slide-in-from-top-2">
          <label className="block text-sm font-medium text-blue-900 mb-1">
            Configure average revenue per appointment ($)
          </label>
          <div className="flex items-center gap-2 max-w-xs">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
              <input 
                type="number" 
                value={avgRevenue}
                onChange={(e) => setAvgRevenue(Number(e.target.value) || 0)}
                className="w-full pl-7 pr-3 py-2 text-sm border-gray-200 rounded-lg focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <button 
              onClick={() => setShowSettings(false)}
              className="px-3 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700"
            >
              Done
            </button>
          </div>
          <p className="text-xs text-blue-700 mt-2">
            This value is used to estimate the total revenue lost due to no-shows.
          </p>
        </div>
      )}

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* No-Show Rate */}
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-500">No-Show Rate</span>
            <div className="p-2 bg-red-50 text-red-600 rounded-lg">
              <CalendarX className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <h3 className="text-2xl font-bold text-gray-900">{data.noShowRate.toFixed(1)}%</h3>
            {trendDirection === 'down' ? (
              <span className="flex items-center text-xs font-medium text-green-600">
                <TrendingDown className="w-3 h-3 mr-1" /> Improving
              </span>
            ) : trendDirection === 'up' ? (
              <span className="flex items-center text-xs font-medium text-red-600">
                <TrendingUp className="w-3 h-3 mr-1" /> Worsening
              </span>
            ) : null}
          </div>
          <p className="text-xs text-gray-500 mt-1">{data.noShows} out of {data.totalAppointments} appointments</p>
        </div>

        {/* Revenue Impact */}
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-500">Revenue Lost</span>
            <div className="p-2 bg-orange-50 text-orange-600 rounded-lg">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-gray-900">${data.revenueImpact.toLocaleString()}</h3>
          <p className="text-xs text-gray-500 mt-1">Estimated impact this period</p>
        </div>

        {/* Best Service */}
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-500">Most Reliable Service</span>
            <div className="p-2 bg-green-50 text-green-600 rounded-lg">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-lg font-bold text-gray-900 truncate" title={bestService?.service || 'N/A'}>
            {bestService?.service || 'N/A'}
          </h3>
          <p className="text-xs text-gray-500 mt-1">
            {bestService ? `${bestService.rate.toFixed(1)}% no-show rate` : 'Not enough data'}
          </p>
        </div>
        
        {/* Worst Service */}
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-500">Highest Risk Service</span>
            <div className="p-2 bg-red-50 text-red-600 rounded-lg">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-lg font-bold text-gray-900 truncate" title={worstService?.service || 'N/A'}>
            {worstService?.service || 'N/A'}
          </h3>
          <p className="text-xs text-gray-500 mt-1">
            {worstService ? `${worstService.rate.toFixed(1)}% no-show rate` : 'Not enough data'}
          </p>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900 mb-6">No-Show Rate Trend</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.trend} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRate" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis 
                  dataKey="date" 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: '#6b7280' }}
                  tickFormatter={(val) => {
                    const d = new Date(val);
                    return `${d.getMonth()+1}/${d.getDate()}`;
                  }}
                  minTickGap={20}
                />
                <YAxis 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: '#6b7280' }}
                  tickFormatter={(val) => `${val}%`}
                />
                <Tooltip 
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  formatter={(value: any) => [`${Number(value).toFixed(1)}%`, 'No-Show Rate']}
                  labelFormatter={(label) => new Date(label as string).toLocaleDateString()}
                />
                <Area 
                  type="monotone" 
                  dataKey="rate" 
                  stroke="#ef4444" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#colorRate)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Table by Service */}
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex flex-col">
          <h3 className="text-sm font-bold text-gray-900 mb-6">Breakdown by Service</h3>
          
          <div className="flex-1 overflow-auto">
            {data.byService.length > 0 ? (
              <div className="space-y-4">
                {data.byService.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between">
                    <div className="flex-1 min-w-0 pr-4">
                      <p className="text-sm font-medium text-gray-900 truncate">{item.service}</p>
                      <p className="text-xs text-gray-500">{item.noShows} / {item.total} no-shows</p>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold text-gray-900">{item.rate.toFixed(1)}%</div>
                      {/* Simple visual bar */}
                      <div className="w-16 h-1.5 bg-gray-100 rounded-full mt-1 overflow-hidden">
                        <div 
                          className={`h-full rounded-full ${item.rate > 20 ? 'bg-red-500' : item.rate > 10 ? 'bg-orange-500' : 'bg-green-500'}`}
                          style={{ width: `${Math.min(item.rate, 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <Activity className="w-8 h-8 text-gray-300 mb-2" />
                <p className="text-sm text-gray-500">No services booked in this period.</p>
              </div>
            )}
          </div>
        </div>
      </div>
      
    </div>
  );
}
