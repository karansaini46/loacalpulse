'use client';
import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Smartphone, Monitor, Tablet } from 'lucide-react';

interface DeviceChartProps {
  breakdown: {
    mobile: number;
    tablet: number;
    desktop: number;
  };
}

const COLORS = {
  mobile: '#6366f1',  // indigo-500
  desktop: '#334155', // slate-700
  tablet: '#94a3b8'   // slate-400
};

export function DeviceChart({ breakdown }: DeviceChartProps) {
  const total = breakdown.mobile + breakdown.tablet + breakdown.desktop;
  
  const data = [
    { name: 'Mobile', value: breakdown.mobile, color: COLORS.mobile },
    { name: 'Desktop', value: breakdown.desktop, color: COLORS.desktop },
    { name: 'Tablet', value: breakdown.tablet, color: COLORS.tablet },
  ].filter(d => d.value > 0);

  const getPercentage = (value: number) => {
    if (total === 0) return 0;
    return Math.round((value / total) * 100);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col h-full">
      <h3 className="text-lg font-semibold text-slate-900 mb-6">Devices</h3>
      
      {total === 0 ? (
        <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">
          No device data available
        </div>
      ) : (
        <>
          <div className="h-[200px] w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={2}
                  dataKey="value"
                  stroke="none"
                >
                  {data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(value: any) => [Number(value).toLocaleString(), 'Visitors']}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
              </PieChart>
            </ResponsiveContainer>
            
            {/* Center Text */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-bold text-slate-900">{total.toLocaleString()}</span>
              <span className="text-xs text-slate-500">Total</span>
            </div>
          </div>
          
          {/* Custom Legend */}
          <div className="mt-6 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-indigo-500" />
                <span className="text-sm font-medium text-slate-700">Mobile</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-slate-900">{breakdown.mobile.toLocaleString()}</span>
                <span className="text-xs text-slate-500 w-8 text-right">{getPercentage(breakdown.mobile)}%</span>
              </div>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Monitor className="w-4 h-4 text-slate-700" />
                <span className="text-sm font-medium text-slate-700">Desktop</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-slate-900">{breakdown.desktop.toLocaleString()}</span>
                <span className="text-xs text-slate-500 w-8 text-right">{getPercentage(breakdown.desktop)}%</span>
              </div>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Tablet className="w-4 h-4 text-slate-400" />
                <span className="text-sm font-medium text-slate-700">Tablet</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-slate-900">{breakdown.tablet.toLocaleString()}</span>
                <span className="text-xs text-slate-500 w-8 text-right">{getPercentage(breakdown.tablet)}%</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
