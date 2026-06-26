'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { MetricsBar } from './components/MetricsBar';
import { VisitorsChart } from './components/VisitorsChart';
import { TopPages } from './components/TopPages';
import { TrafficSources } from './components/TrafficSources';
import { DeviceChart } from './components/DeviceChart';
import { RealtimeBadge } from './components/RealtimeBadge';
import { ChevronDown, Copy, Check } from 'lucide-react';

// Mock data generator for visual testing since API wiring is pending
const generateMockData = (days: number) => {
  const chartData = [];
  const now = new Date();
  let baseVisitors = 500;
  
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(now.getDate() - i);
    
    // Add some random variance and a slight upward trend
    const dailyVisitors = Math.max(10, Math.floor(baseVisitors + (Math.random() * 200 - 50) + (days - i) * 10));
    const pageviews = Math.floor(dailyVisitors * (1.5 + Math.random()));
    
    chartData.push({
      date: d.toISOString().split('T')[0],
      visitors: dailyVisitors,
      pageviews: pageviews,
    });
    
    baseVisitors = dailyVisitors;
  }
  
  return {
    chartData,
    metrics: {
      visitors: chartData.reduce((acc, curr) => acc + curr.visitors, 0),
      pageviews: chartData.reduce((acc, curr) => acc + curr.pageviews, 0),
      bounceRate: 42.5,
      avgDuration: '2m 14s',
      periodChange: { visitors: 12.5 }
    },
    topPages: [
      { url: '/', visitors: Math.floor(baseVisitors * 3), percent: 100 },
      { url: '/pricing', visitors: Math.floor(baseVisitors * 1.5), percent: 50 },
      { url: '/blog/introducing-localpulse', visitors: Math.floor(baseVisitors * 0.8), percent: 27 },
      { url: '/docs/getting-started', visitors: Math.floor(baseVisitors * 0.4), percent: 13 },
      { url: '/contact', visitors: Math.floor(baseVisitors * 0.2), percent: 7 },
    ],
    sources: [
      { source: 'Google', visitors: Math.floor(baseVisitors * 2.5), percent: 100 },
      { source: '', visitors: Math.floor(baseVisitors * 1.2), percent: 48 }, // Direct
      { source: 'Twitter', visitors: Math.floor(baseVisitors * 0.9), percent: 36 },
      { source: 'indiehackers.com', visitors: Math.floor(baseVisitors * 0.3), percent: 12 },
    ],
    devices: {
      mobile: Math.floor(baseVisitors * 2.2),
      desktop: Math.floor(baseVisitors * 1.5),
      tablet: Math.floor(baseVisitors * 0.3),
    }
  };
};

export default function AnalyticsDashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const rangeQuery = searchParams.get('range') || '30d';
  const validRanges = ['7d', '30d', '90d'];
  const activeRange = validRanges.includes(rangeQuery) ? rangeQuery : '30d';
  const days = parseInt(activeRange.replace('d', ''));
  
  // State
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [siteId, setSiteId] = useState('site-123'); // Mock site ID
  const [isEmpty, setIsEmpty] = useState(false); // Toggle to test empty state
  const [copied, setCopied] = useState(false);
  
  // Simulated data fetching
  useEffect(() => {
    setLoading(true);
    
    // Simulate network delay
    const timer = setTimeout(() => {
      if (isEmpty) {
        setData(null);
      } else {
        setData(generateMockData(days));
      }
      setLoading(false);
    }, 800);
    
    return () => clearTimeout(timer);
  }, [activeRange, siteId, isEmpty]);

  const handleRangeChange = (newRange: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('range', newRange);
    router.push(`?${params.toString()}`);
  };

  const copySnippet = () => {
    const snippet = `<script defer src="https://app.localpulse.io/lp.js?token=tok_${siteId}"></script>`;
    navigator.clipboard.writeText(snippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-900">Analytics</h1>
          <div className="h-6 w-px bg-slate-200 hidden md:block"></div>
          
          {/* Mock Site Selector */}
          <button className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors">
            acme.com
            <ChevronDown className="w-4 h-4 text-slate-400" />
          </button>
        </div>
        
        <div className="flex items-center gap-4">
          <RealtimeBadge siteId={siteId} />
          
          {/* Date Range Selector */}
          <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
            {['7d', '30d', '90d'].map((r) => (
              <button
                key={r}
                onClick={() => handleRangeChange(r)}
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${
                  activeRange === r 
                    ? 'bg-white text-slate-900 shadow-sm' 
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {r.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        // Loading Skeleton
        <div className="animate-pulse space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => <div key={i} className="h-32 bg-slate-200 rounded-xl"></div>)}
          </div>
          <div className="h-[360px] bg-slate-200 rounded-xl w-full"></div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="h-[400px] bg-slate-200 rounded-xl"></div>
              <div className="h-[400px] bg-slate-200 rounded-xl"></div>
            </div>
            <div className="h-[400px] bg-slate-200 rounded-xl"></div>
          </div>
        </div>
      ) : isEmpty || !data ? (
        // Empty State / Embed Snippet Modal
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-10 max-w-3xl mx-auto text-center mt-12">
          <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-3">Add the tracking snippet to your site</h2>
          <p className="text-slate-600 mb-8 max-w-lg mx-auto">
            To start seeing analytics, you need to add our lightweight tracking snippet to the <code>&lt;head&gt;</code> of your website.
          </p>
          
          <div className="bg-slate-900 rounded-xl p-4 flex items-center justify-between text-left mb-8">
            <code className="text-indigo-300 text-sm overflow-x-auto whitespace-nowrap scrollbar-hide">
              &lt;script defer src="https://app.localpulse.io/lp.js?token=tok_{siteId}"&gt;&lt;/script&gt;
            </code>
            <button 
              onClick={copySnippet}
              className="ml-4 p-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors flex-shrink-0"
              title="Copy snippet"
            >
              {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
              <h4 className="font-semibold text-slate-900 mb-1 text-sm">Next.js</h4>
              <p className="text-xs text-slate-500">Add to your root <code>layout.tsx</code> before the closing body tag.</p>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
              <h4 className="font-semibold text-slate-900 mb-1 text-sm">WordPress</h4>
              <p className="text-xs text-slate-500">Install the "Insert Headers and Footers" plugin and paste the snippet.</p>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
              <h4 className="font-semibold text-slate-900 mb-1 text-sm">Webflow</h4>
              <p className="text-xs text-slate-500">Go to Project Settings {'>'} Custom Code {'>'} Head Code.</p>
            </div>
          </div>
        </div>
      ) : (
        // Main Dashboard Content
        <>
          <MetricsBar {...data.metrics} />
          
          <VisitorsChart data={data.chartData} />
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
              <TopPages pages={data.topPages} />
              <TrafficSources sources={data.sources} />
            </div>
            <div className="col-span-1">
              <DeviceChart breakdown={data.devices} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
