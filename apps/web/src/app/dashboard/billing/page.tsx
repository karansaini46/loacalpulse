'use client'

import { useState, useEffect } from 'react'
import { api } from '@/lib/api'
import { CreditCard, ExternalLink, Loader2, Check, Sparkles, Zap, Building2 } from 'lucide-react'

interface SubscriptionInfo {
  planTier: string
  status: string
  currentPeriodEnd: string | null
  usage: {
    sites: number
    keywords: number
    businesses: number
    appointmentsThisMonth: number
  }
}

const PLANS = [
  {
    tier: 'free',
    name: 'Free',
    price: '$0',
    period: '/mo',
    description: 'Get started with basics',
    icon: Zap,
    features: ['1 site uptime monitoring', '5 keywords tracked', '1 business profile', '20 appointments/mo', 'Basic email alerts'],
    limits: { sites: 1, keywords: 5, businesses: 1, appointments: 20 },
  },
  {
    tier: 'pro',
    name: 'Pro',
    price: '$29',
    period: '/mo',
    description: 'For growing businesses',
    icon: Sparkles,
    popular: true,
    features: ['10 sites uptime monitoring', '50 keywords tracked', '3 business profiles', '200 appointments/mo', 'All alert channels', 'SMS reminders', 'AI review responses'],
    limits: { sites: 10, keywords: 50, businesses: 3, appointments: 200 },
  },
  {
    tier: 'agency',
    name: 'Agency',
    price: '$79',
    period: '/mo',
    description: 'Unlimited everything',
    icon: Building2,
    features: ['Unlimited sites', 'Unlimited keywords', 'Unlimited businesses', 'Unlimited appointments', 'All alert channels', 'Priority support', 'White-label ready'],
    limits: { sites: -1, keywords: -1, businesses: -1, appointments: -1 },
  },
]

export default function BillingPage() {
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  useEffect(() => {
    const fetchSubscription = async () => {
      try {
        const data = await api.get<SubscriptionInfo>('/billing/subscription')
        setSubscription(data)
      } catch (err: unknown) {
        console.error('Failed to fetch subscription:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchSubscription()
  }, [])

  const handleCheckout = async (planTier: string) => {
    setActionLoading(planTier)
    try {
      const { url } = await api.post<{ url: string }>('/billing/checkout', { planTier })
      window.location.href = url
    } catch (err: unknown) {
      console.error('Checkout failed:', err)
      alert('Failed to start checkout. Please try again.')
    } finally {
      setActionLoading(null)
    }
  }

  const handlePortal = async () => {
    setActionLoading('portal')
    try {
      const { url } = await api.post<{ url: string }>('/billing/portal', {})
      window.location.href = url
    } catch (err: unknown) {
      console.error('Portal failed:', err)
      alert('Failed to open billing portal.')
    } finally {
      setActionLoading(null)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
      </div>
    )
  }

  const currentTier = subscription?.planTier || 'free'

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Billing & Plans</h1>
          <p className="mt-1 text-sm text-slate-500">Manage your subscription and usage</p>
        </div>
        {currentTier !== 'free' && (
          <button
            onClick={handlePortal}
            disabled={actionLoading === 'portal'}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 transition-colors disabled:opacity-70"
          >
            {actionLoading === 'portal' ? <Loader2 className="h-4 w-4 animate-spin" /> : <ExternalLink className="h-4 w-4" />}
            Manage Billing
          </button>
        )}
      </div>

      {/* Current Plan Summary */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100">
            <CreditCard className="h-5 w-5 text-indigo-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Current Plan</h2>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-700 uppercase">
                {currentTier}
              </span>
              {subscription?.currentPeriodEnd && (
                <span className="text-xs text-slate-500">
                  Renews {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Usage bars */}
        {subscription?.usage && (
          <div className="grid grid-cols-2 gap-4 mt-4">
            {[
              { label: 'Sites', current: subscription.usage.sites, limit: PLANS.find(p => p.tier === currentTier)?.limits.sites || 1 },
              { label: 'Keywords', current: subscription.usage.keywords, limit: PLANS.find(p => p.tier === currentTier)?.limits.keywords || 5 },
              { label: 'Businesses', current: subscription.usage.businesses, limit: PLANS.find(p => p.tier === currentTier)?.limits.businesses || 1 },
              { label: 'Appointments', current: subscription.usage.appointmentsThisMonth, limit: PLANS.find(p => p.tier === currentTier)?.limits.appointments || 20 },
            ].map(({ label, current, limit }) => (
              <div key={label} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-slate-600">{label}</span>
                  <span className="text-xs text-slate-500">
                    {current} / {limit === -1 ? '∞' : limit}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-200">
                  <div
                    className={`h-full rounded-full transition-all ${
                      limit !== -1 && current >= limit ? 'bg-red-500' : 'bg-indigo-500'
                    }`}
                    style={{ width: limit === -1 ? '10%' : `${Math.min((current / limit) * 100, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {PLANS.map((plan) => {
          const isCurrent = currentTier === plan.tier
          const isDowngrade = (currentTier === 'agency' && plan.tier !== 'agency') || (currentTier === 'pro' && plan.tier === 'free')

          return (
            <div
              key={plan.tier}
              className={`relative rounded-xl border p-6 shadow-sm transition-all ${
                plan.popular
                  ? 'border-indigo-300 bg-white ring-2 ring-indigo-500/20'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="rounded-full bg-indigo-600 px-3 py-1 text-xs font-bold text-white shadow-lg shadow-indigo-600/25">
                    MOST POPULAR
                  </span>
                </div>
              )}

              <div className="flex items-center gap-3 mb-4">
                <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                  plan.popular ? 'bg-indigo-100' : 'bg-slate-100'
                }`}>
                  <plan.icon className={`h-5 w-5 ${plan.popular ? 'text-indigo-600' : 'text-slate-600'}`} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
                  <p className="text-xs text-slate-500">{plan.description}</p>
                </div>
              </div>

              <div className="mb-6">
                <span className="text-3xl font-bold text-slate-900">{plan.price}</span>
                <span className="text-sm text-slate-500">{plan.period}</span>
              </div>

              <ul className="mb-6 space-y-2.5">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm text-slate-600">
                    <Check className="h-4 w-4 mt-0.5 shrink-0 text-indigo-500" />
                    {feature}
                  </li>
                ))}
              </ul>

              {isCurrent ? (
                <button
                  disabled
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-500 cursor-default"
                >
                  Current Plan
                </button>
              ) : isDowngrade ? (
                <button
                  onClick={handlePortal}
                  disabled={actionLoading === 'portal'}
                  className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-70"
                >
                  Manage via Portal
                </button>
              ) : (
                <button
                  onClick={() => handleCheckout(plan.tier)}
                  disabled={actionLoading === plan.tier}
                  className={`w-full rounded-lg px-4 py-2.5 text-sm font-semibold transition-all disabled:opacity-70 flex items-center justify-center gap-2 ${
                    plan.popular
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-700'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  {actionLoading === plan.tier ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    `Upgrade to ${plan.name}`
                  )}
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
