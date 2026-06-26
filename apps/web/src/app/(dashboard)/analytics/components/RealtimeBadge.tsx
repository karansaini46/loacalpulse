'use client';

import React, { useEffect, useState } from 'react';


interface RealtimeBadgeProps {
  siteId: string;
}

export function RealtimeBadge({ siteId }: RealtimeBadgeProps) {
  const [activeVisitors, setActiveVisitors] = useState<number | null>(null);

  useEffect(() => {
    if (!siteId) return;

    let mounted = true;
    let timeoutId: NodeJS.Timeout;

    const fetchRealtime = async () => {
      try {
        // Mocking the call since we don't have a fully defined API client setup in standard files yet,
        // but assuming there is an endpoint or we just simulate it for the UI.
        // In a real app this would be: 
        // const res = await fetch(`/api/analytics/realtime?siteId=${siteId}`);
        // const data = await res.json();
        
        // Simulating the API response for UI purposes
        const mockVisitors = Math.floor(Math.random() * 50) + 5;
        
        if (mounted) {
          setActiveVisitors(mockVisitors);
        }
      } catch (error) {
        console.error('Failed to fetch realtime visitors:', error);
      } finally {
        if (mounted) {
          timeoutId = setTimeout(fetchRealtime, 30000); // 30 seconds
        }
      }
    };

    fetchRealtime();

    return () => {
      mounted = false;
      clearTimeout(timeoutId);
    };
  }, [siteId]);

  if (activeVisitors === null) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-full animate-pulse">
        <div className="w-2 h-2 rounded-full bg-slate-300"></div>
        <span className="text-xs font-medium text-slate-400">Loading...</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 border border-green-200 rounded-full transition-all">
      <div className="relative flex h-2 w-2">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
        <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
      </div>
      <span className="text-xs font-medium text-green-700">
        <span className="font-bold">{activeVisitors}</span> visitors right now
      </span>
    </div>
  );
}
