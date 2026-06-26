import { Activity, BarChart2, TrendingUp, Star, Calendar } from 'lucide-react'

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard Overview</h1>
        <p className="mt-1 text-sm text-slate-500">
          Welcome back! Here's what's happening with your business today.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {/* Uptime Card */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-slate-500">Uptime</h3>
            <Activity className="h-5 w-5 text-indigo-500" />
          </div>
          <div className="mt-4">
            <p className="text-3xl font-bold text-slate-900">99.9%</p>
            <p className="mt-1 text-sm text-slate-600">3 sites monitored</p>
          </div>
        </div>

        {/* Analytics Card */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-slate-500">Analytics</h3>
            <BarChart2 className="h-5 w-5 text-indigo-500" />
          </div>
          <div className="mt-4">
            <p className="text-3xl font-bold text-slate-900">1,248</p>
            <p className="mt-1 text-sm text-slate-600">visitors today</p>
          </div>
        </div>

        {/* SEO Card */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-slate-500">SEO Tracker</h3>
            <TrendingUp className="h-5 w-5 text-indigo-500" />
          </div>
          <div className="mt-4">
            <p className="text-3xl font-bold text-slate-900">42</p>
            <p className="mt-1 text-sm text-slate-600">keywords tracked</p>
          </div>
        </div>

        {/* Reviews Card */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-slate-500">Reviews</h3>
            <Star className="h-5 w-5 text-indigo-500" />
          </div>
          <div className="mt-4">
            <p className="text-3xl font-bold text-slate-900">12</p>
            <p className="mt-1 text-sm text-slate-600">new reviews this week</p>
          </div>
        </div>

        {/* Appointments Card */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-slate-500">Appointments</h3>
            <Calendar className="h-5 w-5 text-indigo-500" />
          </div>
          <div className="mt-4">
            <p className="text-3xl font-bold text-slate-900">8</p>
            <p className="mt-1 text-sm text-slate-600">scheduled today</p>
          </div>
        </div>
      </div>
    </div>
  )
}
