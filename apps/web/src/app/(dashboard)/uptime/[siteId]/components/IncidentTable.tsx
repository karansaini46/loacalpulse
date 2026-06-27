'use client';

import React, { useState } from 'react';
import { Incident } from '@/types/uptime';
import { ChevronDown, ChevronRight, AlertCircle, CheckCircle2 } from 'lucide-react';

interface IncidentTableProps {
  incidents: Incident[];
}

export default function IncidentTable({ incidents }: IncidentTableProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return 'Ongoing';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    if (m === 0) return `${s}s`;
    const h = Math.floor(m / 60);
    const rem = m % 60;
    if (h === 0) return `${m}m`;
    return `${h}h ${rem}m`;
  };

  const formatDate = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
      <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Incident History</h3>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 dark:bg-gray-900/50 text-gray-500 dark:text-gray-400">
            <tr>
              <th className="px-6 py-3 font-medium w-10"></th>
              <th className="px-6 py-3 font-medium">Status</th>
              <th className="px-6 py-3 font-medium">Started</th>
              <th className="px-6 py-3 font-medium">Duration</th>
              <th className="px-6 py-3 font-medium">Cause</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
            {incidents.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                  No incidents recorded.
                </td>
              </tr>
            ) : (
              incidents.map((incident) => (
                <React.Fragment key={incident.id}>
                  <tr 
                    className="hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer transition-colors"
                    onClick={() => toggleExpand(incident.id)}
                  >
                    <td className="px-6 py-4">
                      {expandedId === incident.id ? (
                        <ChevronDown className="w-4 h-4 text-gray-400" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-gray-400" />
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {incident.status === 'RESOLVED' ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400">
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          Resolved
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400">
                          <span className="relative flex h-2 w-2 mr-1.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                          </span>
                          Ongoing
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-600 dark:text-gray-300">
                      {formatDate(incident.startedAt)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-600 dark:text-gray-300">
                      {formatDuration(incident.durationSeconds)}
                    </td>
                    <td className="px-6 py-4 text-gray-600 dark:text-gray-300 relative group">
                      <div className="truncate max-w-[200px] md:max-w-[400px]">
                        {incident.cause}
                      </div>
                      <div className="absolute hidden group-hover:block z-10 bg-gray-900 text-white text-xs rounded p-2 -top-8 left-6 w-max max-w-xs shadow-lg">
                        {incident.cause}
                      </div>
                    </td>
                  </tr>
                  
                  {/* Expanded Row */}
                  {expandedId === incident.id && (
                    <tr className="bg-gray-50/50 dark:bg-gray-900/20">
                      <td colSpan={5} className="px-6 py-4">
                        <div className="pl-8 py-2 border-l-2 border-gray-200 dark:border-gray-700 ml-4 space-y-4">
                          <div className="relative">
                            <div className="absolute w-3 h-3 bg-red-500 rounded-full -left-[1.4rem] top-1 ring-4 ring-gray-50 dark:ring-gray-900"></div>
                            <p className="text-sm font-medium text-gray-900 dark:text-white">Incident Started</p>
                            <p className="text-xs text-gray-500 mt-1">{formatDate(incident.startedAt)} - {incident.cause}</p>
                          </div>
                          
                          {incident.status === 'RESOLVED' && incident.resolvedAt && (
                            <div className="relative">
                              <div className="absolute w-3 h-3 bg-emerald-500 rounded-full -left-[1.4rem] top-1 ring-4 ring-gray-50 dark:ring-gray-900"></div>
                              <p className="text-sm font-medium text-gray-900 dark:text-white">Incident Resolved</p>
                              <p className="text-xs text-gray-500 mt-1">{formatDate(incident.resolvedAt)} - Service restored to normal operational levels.</p>
                            </div>
                          )}
                          
                          {incident.status === 'ONGOING' && (
                            <div className="relative">
                              <div className="absolute w-3 h-3 bg-amber-500 rounded-full -left-[1.4rem] top-1 ring-4 ring-gray-50 dark:ring-gray-900"></div>
                              <p className="text-sm font-medium text-gray-900 dark:text-white">Investigating</p>
                              <p className="text-xs text-gray-500 mt-1">Our team is actively investigating the root cause.</p>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
