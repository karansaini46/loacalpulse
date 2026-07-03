import React from 'react';
import Link from 'next/link';
import { ChevronRight, ArrowLeft } from 'lucide-react';
import { RankHistoryChart, RankHistoryData } from '../RankHistoryChart';

// Dummy data generator for demonstration purposes
const generateMockData = (keywordId: string) => {
  const keyword = keywordId.replace(/-/g, ' ');
  const data: RankHistoryData[] = [];
  const today = new Date();
  let currentPosition = Math.floor(Math.random() * 20) + 1; // Start between 1-20

  for (let i = 90; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    
    // Sometimes introduce a gap
    if (Math.random() > 0.95) {
      data.push({ date: d.toISOString(), position: null });
      continue;
    }

    // Fluctuate position
    const change = Math.floor(Math.random() * 5) - 2;
    currentPosition = Math.max(1, Math.min(100, currentPosition + change));
    
    data.push({ date: d.toISOString(), position: currentPosition });
  }

  const checks = [...data].reverse().slice(0, 14).map(d => ({
    date: d.date,
    position: d.position,
    url: d.position ? `https://example.com/blog/${keyword.replace(/\\s+/g, '-')}` : null
  }));

  const positions = data.map(d => d.position).filter((p): p is number => p !== null);
  const bestPosition = positions.length > 0 ? Math.min(...positions) : null;
  const totalChecks = positions.length;

  let currentStreak = 0;
  for (let i = data.length - 1; i >= 0; i--) {
    if (data[i].position !== null && data[i].position! <= 10) {
      currentStreak++;
    } else {
      break;
    }
  }

  return {
    keyword,
    country: 'US', // Default mock country
    currentPosition: positions.length > 0 ? positions[positions.length - 1] : null,
    data,
    bestPosition,
    currentStreak,
    totalChecks,
    recentChecks: checks
  };
};

export default function KeywordDetailPage({ params }: { params: { keywordId: string } }) {
  const mockData = generateMockData(params.keywordId);
  const { keyword, country, currentPosition, data, bestPosition, currentStreak, totalChecks, recentChecks } = mockData;

  const getPositionBadgeColor = (pos: number | null) => {
    if (pos === null) return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
    if (pos <= 3) return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400';
    if (pos <= 10) return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400';
    if (pos <= 20) return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400';
    return 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-400';
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Breadcrumb & Navigation */}
      <nav className="flex items-center text-sm font-medium text-gray-500 dark:text-gray-400">
        <Link href="/seo" className="hover:text-gray-900 dark:hover:text-white transition-colors flex items-center gap-1">
          <ArrowLeft className="w-4 h-4" />
          SEO Tracker
        </Link>
        <ChevronRight className="w-4 h-4 mx-2" />
        <span className="text-gray-900 dark:text-gray-100 capitalize">{keyword}</span>
      </nav>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white capitalize flex items-center gap-3">
            {keyword}
            <span className="text-xl" title="United States">🇺🇸</span>
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Tracking performance for the past 90 days
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-end">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">
              Current Rank
            </span>
            <span className={`px-3 py-1 rounded-full text-sm font-bold border ${getPositionBadgeColor(currentPosition)}`}>
              {currentPosition ? `#${currentPosition}` : 'N/A'}
            </span>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-gray-900 p-6 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Best Position Ever</h3>
          <p className="text-2xl font-bold text-gray-900 dark:text-white mt-2">
            {bestPosition ? `#${bestPosition}` : '-'}
          </p>
        </div>
        <div className="bg-white dark:bg-gray-900 p-6 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Current Top 10 Streak</h3>
          <p className="text-2xl font-bold text-gray-900 dark:text-white mt-2">
            {currentStreak} {currentStreak === 1 ? 'day' : 'days'}
          </p>
        </div>
        <div className="bg-white dark:bg-gray-900 p-6 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Checks</h3>
          <p className="text-2xl font-bold text-gray-900 dark:text-white mt-2">
            {totalChecks}
          </p>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-white dark:bg-gray-900 p-6 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Rank History (90 Days)</h2>
        </div>
        <RankHistoryChart data={data} keyword={keyword} />
      </div>

      {/* Recent Checks Table */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-200 dark:border-gray-800">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Checks (Last 14)</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
            <thead className="bg-gray-50 dark:bg-gray-800/50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Date
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Position
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  URL Found
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-800">
              {recentChecks.map((check, idx) => (
                <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">
                    {new Date(check.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getPositionBadgeColor(check.position)}`}>
                      {check.position ? `#${check.position}` : 'N/A'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400 truncate max-w-md">
                    {check.url ? (
                      <a href={check.url} target="_blank" rel="noopener noreferrer" className="text-indigo-600 dark:text-indigo-400 hover:underline">
                        {check.url}
                      </a>
                    ) : (
                      <span className="text-gray-400 dark:text-gray-600 italic">Not found in top 100</span>
                    )}
                  </td>
                </tr>
              ))}
              {recentChecks.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-6 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                    No recent checks available
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
