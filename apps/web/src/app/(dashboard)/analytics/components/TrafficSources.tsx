'use client';
import React, { useState } from 'react';

interface SourceData {
  source: string;
  visitors: number;
  percent: number;
}

interface TrafficSourcesProps {
  sources: SourceData[];
}

export function TrafficSources({ sources }: TrafficSourcesProps) {
  const [expanded, setExpanded] = useState(false);
  
  const displaySources = expanded ? sources : sources.slice(0, 5);
  
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col h-full">
      <h3 className="text-lg font-semibold text-slate-900 mb-4">Traffic Sources</h3>
      
      <div className="flex-1">
        <div className="grid grid-cols-12 text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 px-2">
          <div className="col-span-8">Source</div>
          <div className="col-span-2 text-right">Visitors</div>
          <div className="col-span-2 text-right">%</div>
        </div>
        
        <div className="space-y-1">
          {displaySources.length === 0 ? (
            <div className="text-center py-6 text-slate-500 text-sm">No source data available</div>
          ) : (
            displaySources.map((item, i) => {
              const displaySource = item.source === '' ? 'Direct' : item.source;
              return (
                <div key={i} className="relative group">
                  {/* Progress bar background */}
                  <div 
                    className="absolute top-0 left-0 h-full bg-slate-100 rounded"
                    style={{ width: `${item.percent}%` }}
                  />
                  
                  {/* Content */}
                  <div className="relative grid grid-cols-12 items-center text-sm py-2 px-2 rounded hover:bg-slate-50/50 transition-colors">
                    <div className="col-span-8 flex items-center gap-2 overflow-hidden pr-2">
                      <span className="truncate text-slate-700 font-medium">
                        {displaySource}
                      </span>
                    </div>
                    <div className="col-span-2 text-right text-slate-600">
                      {item.visitors.toLocaleString()}
                    </div>
                    <div className="col-span-2 text-right text-slate-500 text-xs">
                      {Math.round(item.percent)}%
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
      
      {sources.length > 5 && (
        <button 
          onClick={() => setExpanded(!expanded)}
          className="mt-4 text-sm font-medium text-slate-600 hover:text-slate-900 w-full py-2 rounded-lg hover:bg-slate-50 transition-colors"
        >
          {expanded ? 'Show less' : 'View all sources'}
        </button>
      )}
    </div>
  );
}
