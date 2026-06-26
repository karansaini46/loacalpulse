'use client';
import React, { useState } from 'react';
import { ExternalLink } from 'lucide-react';

interface PageData {
  url: string;
  visitors: number;
  percent: number;
}

interface TopPagesProps {
  pages: PageData[];
}

export function TopPages({ pages }: TopPagesProps) {
  const [expanded, setExpanded] = useState(false);
  
  const displayPages = expanded ? pages : pages.slice(0, 5);
  
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col h-full">
      <h3 className="text-lg font-semibold text-slate-900 mb-4">Top Pages</h3>
      
      <div className="flex-1">
        <div className="grid grid-cols-12 text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 px-2">
          <div className="col-span-8">Page URL</div>
          <div className="col-span-2 text-right">Visitors</div>
          <div className="col-span-2 text-right">%</div>
        </div>
        
        <div className="space-y-1">
          {displayPages.length === 0 ? (
            <div className="text-center py-6 text-slate-500 text-sm">No page data available</div>
          ) : (
            displayPages.map((page, i) => {
              const displayUrl = page.url.length > 50 ? page.url.substring(0, 47) + '...' : page.url;
              return (
                <div key={i} className="relative group">
                  {/* Progress bar background */}
                  <div 
                    className="absolute top-0 left-0 h-full bg-indigo-50 rounded"
                    style={{ width: `${page.percent}%` }}
                  />
                  
                  {/* Content */}
                  <div className="relative grid grid-cols-12 items-center text-sm py-2 px-2 rounded hover:bg-slate-50/50 transition-colors">
                    <div className="col-span-8 flex items-center gap-2 overflow-hidden pr-2">
                      <span className="truncate text-slate-700 font-medium cursor-help" title={page.url}>
                        {displayUrl}
                      </span>
                      <a href={page.url} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <div className="col-span-2 text-right text-slate-600">
                      {page.visitors.toLocaleString()}
                    </div>
                    <div className="col-span-2 text-right text-slate-500 text-xs">
                      {Math.round(page.percent)}%
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
      
      {pages.length > 5 && (
        <button 
          onClick={() => setExpanded(!expanded)}
          className="mt-4 text-sm font-medium text-indigo-600 hover:text-indigo-700 w-full py-2 rounded-lg hover:bg-indigo-50 transition-colors"
        >
          {expanded ? 'Show less' : 'View all pages'}
        </button>
      )}
    </div>
  );
}
