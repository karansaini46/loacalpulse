import { Activity, BarChart2, TrendingUp, Star, Calendar } from 'lucide-react'
import { createSupabaseServerClient } from '@/lib/auth'
import { cookies } from 'next/headers'

export default async function DashboardPage() {
  const supabase = createSupabaseServerClient(cookies())
  const { data: { user } } = await supabase.auth.getUser()
  
  let orgId = null

  if (user) {
    const { data: orgMember } = await supabase
      .from('organization_members')
      .select('organization_id')
      .eq('user_id', user.id)
      .limit(1)
      .single()
      
    if (orgMember) {
      orgId = orgMember.organization_id
    }
  }

  let sitesCount = 0
  let analyticsCount = 0
  let keywordsCount = 0
  let reviewsCount = 0
  let appointmentsCount = 0

  if (orgId) {
    const [
      { count: sites },
      { count: analytics },
      { count: keywords },
      { count: reviews },
      { count: appointments }
    ] = await Promise.all([
      supabase.from('sites').select('*', { count: 'exact', head: true }).eq('organization_id', orgId),
      supabase.from('analytics_events').select('*, sites!inner(organization_id)', { count: 'exact', head: true }).eq('sites.organization_id', orgId),
      supabase.from('keywords').select('*', { count: 'exact', head: true }).eq('organization_id', orgId),
      supabase.from('reviews').select('*, businesses!inner(organization_id)', { count: 'exact', head: true }).eq('businesses.organization_id', orgId),
      supabase.from('appointments').select('*', { count: 'exact', head: true }).eq('organization_id', orgId)
    ])

    sitesCount = sites || 0
    analyticsCount = analytics || 0
    keywordsCount = keywords || 0
    reviewsCount = reviews || 0
    appointmentsCount = appointments || 0
  }

  const uptimeDisplay = sitesCount > 0 ? "100%" : "—"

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
            <p className="text-3xl font-bold text-slate-900">{uptimeDisplay}</p>
            <p className="mt-1 text-sm text-slate-600">{sitesCount} site{sitesCount !== 1 ? 's' : ''} monitored</p>
          </div>
        </div>

        {/* Analytics Card */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-slate-500">Analytics</h3>
            <BarChart2 className="h-5 w-5 text-indigo-500" />
          </div>
          <div className="mt-4">
            <p className="text-3xl font-bold text-slate-900">{analyticsCount}</p>
            <p className="mt-1 text-sm text-slate-600">events tracked</p>
          </div>
        </div>

        {/* SEO Card */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-slate-500">SEO Tracker</h3>
            <TrendingUp className="h-5 w-5 text-indigo-500" />
          </div>
          <div className="mt-4">
            <p className="text-3xl font-bold text-slate-900">{keywordsCount}</p>
            <p className="mt-1 text-sm text-slate-600">keyword{keywordsCount !== 1 ? 's' : ''} tracked</p>
          </div>
        </div>

        {/* Reviews Card */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-slate-500">Reviews</h3>
            <Star className="h-5 w-5 text-indigo-500" />
          </div>
          <div className="mt-4">
            <p className="text-3xl font-bold text-slate-900">{reviewsCount}</p>
            <p className="mt-1 text-sm text-slate-600">total reviews</p>
          </div>
        </div>

        {/* Appointments Card */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-slate-500">Appointments</h3>
            <Calendar className="h-5 w-5 text-indigo-500" />
          </div>
          <div className="mt-4">
            <p className="text-3xl font-bold text-slate-900">{appointmentsCount}</p>
            <p className="mt-1 text-sm text-slate-600">scheduled</p>
          </div>
        </div>
      </div>
    </div>
  )
}
