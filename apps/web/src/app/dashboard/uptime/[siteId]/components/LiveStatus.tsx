'use client';

import React, { useEffect, useState, useRef } from 'react';
import { SiteStatus } from '@/types/uptime';

interface LiveStatusProps {
  siteId: string;
  initialStatus: SiteStatus;
}

interface StatusData {
  status: SiteStatus;
  responseTimeMs?: number;
  downSince?: string;
}

export default function LiveStatus({ siteId, initialStatus }: LiveStatusProps) {
  const [data, setData] = useState<StatusData>({
    status: initialStatus,
    responseTimeMs: initialStatus === 'UP' ? 142 : undefined,
    downSince: initialStatus === 'DOWN' ? new Date(Date.now() - 14 * 60000).toISOString() : undefined,
  });
  const [downDurationStr, setDownDurationStr] = useState<string>('');
  
  // Timer for downtime
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (data.status === 'DOWN' && data.downSince) {
      const start = new Date(data.downSince).getTime();
      
      const updateTimer = () => {
        const now = Date.now();
        const diffSecs = Math.floor((now - start) / 1000);
        if (diffSecs < 60) {
          setDownDurationStr(`${diffSecs} seconds`);
        } else {
          const m = Math.floor(diffSecs / 60);
          if (m < 60) setDownDurationStr(`${m} minute${m !== 1 ? 's' : ''}`);
          else {
            const h = Math.floor(m / 60);
            const rem = m % 60;
            setDownDurationStr(`${h} hour${h !== 1 ? 's' : ''} ${rem} min`);
          }
        }
      };
      
      updateTimer();
      interval = setInterval(updateTimer, 1000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [data.status, data.downSince]);

  // Polling for live status
  useEffect(() => {
    const pollStatus = async () => {
      try {
        // In a real app, this would be a real API fetch:
        // const res = await fetch(`/api/sites/${siteId}/status`);
        // if (res.ok) {
        //   const newData = await res.json();
        //   setData(newData);
        // }
        
        // Mock data logic to show it's polling
        console.debug(`Polled status for ${siteId} at ${new Date().toISOString()}`);
      } catch (err) {
        console.error('Failed to poll status', err);
      }
    };

    const pollInterval = setInterval(pollStatus, 30000); // 30 seconds
    return () => clearInterval(pollInterval);
  }, [siteId]);

  const renderStatus = () => {
    switch (data.status) {
      case 'UP':
        return (
          <div className="flex items-center space-x-2 text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-3 py-1.5 rounded-full border border-emerald-100 dark:border-emerald-800/50">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="text-sm font-medium">Online · {data.responseTimeMs || 142}ms</span>
          </div>
        );
      case 'DEGRADED':
        return (
          <div className="flex items-center space-x-2 text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 px-3 py-1.5 rounded-full border border-amber-100 dark:border-amber-800/50">
            <span className="relative flex h-2.5 w-2.5">
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500"></span>
            </span>
            <span className="text-sm font-medium">Slow · {data.responseTimeMs || 6200}ms</span>
          </div>
        );
      case 'DOWN':
        return (
          <div className="flex items-center space-x-2 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-3 py-1.5 rounded-full border border-red-100 dark:border-red-800/50">
            <span className="relative flex h-2.5 w-2.5">
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
            </span>
            <span className="text-sm font-medium">Down for {downDurationStr || 'a few seconds'}</span>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex items-center">
      {renderStatus()}
    </div>
  );
}
