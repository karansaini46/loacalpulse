'use client'

import { useRouter } from 'next/navigation'
import { Activity, Clock, Zap } from 'lucide-react'
import type { SiteWithStatus } from '@localpulse/shared'

function formatRelativeTime(dateString: string | null): string {
  if (!dateString) return 'Never'
  const diff = Date.now() - new Date(dateString).getTime()
  const seconds = Math.floor(diff / 1000)
  if (seconds < 60) return `${seconds}s ago`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

function truncateUrl(url: string): string {
  try {
    const parsed = new URL(url)
    return parsed.hostname
  } catch {
    return url.length > 30 ? url.slice(0, 30) + '…' : url
  }
}

const STATUS_CONFIG = {
  up: { dot: 'bg-emerald-500', ring: 'ring-emerald-500/20', label: 'Up' },
  down: { dot: 'bg-red-500', ring: 'ring-red-500/20', label: 'Down' },
  degraded: { dot: 'bg-amber-500', ring: 'ring-amber-500/20', label: 'Degraded' },
  paused: { dot: 'bg-slate-400', ring: 'ring-slate-400/20', label: 'Paused' },
} as const

interface SiteCardProps {
  site: SiteWithStatus
}

export function SiteCard({ site }: SiteCardProps) {
  const router = useRouter()
  const statusKey = site.lastStatus ?? 'paused'
  const config = STATUS_CONFIG[statusKey] || STATUS_CONFIG.paused

  const uptimeDisplay =
    site.uptimePercentage !== null && site.uptimePercentage !== undefined
      ? `${site.uptimePercentage}%`
      : '—'

  const responseDisplay =
    site.responseTimeMs !== null && site.responseTimeMs !== undefined
      ? `${site.responseTimeMs}ms`
      : '—'

  const uptimeColor =
    site.uptimePercentage === null
      ? 'text-slate-400'
      : site.uptimePercentage >= 99.5
        ? 'text-emerald-600'
        : site.uptimePercentage >= 95
          ? 'text-amber-600'
          : 'text-red-600'

  const uptimeBgColor =
    site.uptimePercentage === null
      ? 'bg-slate-50'
      : site.uptimePercentage >= 99.5
        ? 'bg-emerald-50'
        : site.uptimePercentage >= 95
          ? 'bg-amber-50'
          : 'bg-red-50'

  return (
    <button
      id={`site-card-${site.id}`}
      onClick={() => router.push(`/dashboard/uptime/${site.id}`)}
      className="group relative flex flex-col rounded-xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-all duration-200 hover:border-indigo-200 hover:shadow-md hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
    >
      {/* Header: Status dot + Name */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <span className="relative flex h-3 w-3 shrink-0">
            {statusKey === 'up' && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            )}
            {statusKey === 'down' && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
            )}
            <span className={`relative inline-flex h-3 w-3 rounded-full ${config.dot} ring-4 ${config.ring}`} />
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors">
              {site.name}
            </h3>
            <p className="truncate text-xs text-slate-500 mt-0.5">
              {truncateUrl(site.url)}
            </p>
          </div>
        </div>

        {/* Status badge */}
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
          statusKey === 'up'
            ? 'bg-emerald-50 text-emerald-700'
            : statusKey === 'down'
              ? 'bg-red-50 text-red-700'
              : statusKey === 'degraded'
                ? 'bg-amber-50 text-amber-700'
                : 'bg-slate-100 text-slate-500'
        }`}>
          {config.label}
        </span>
      </div>

      {/* Stats row */}
      <div className="mt-4 flex items-center gap-4 border-t border-slate-100 pt-4">
        {/* Uptime */}
        <div className="flex items-center gap-1.5">
          <Activity className="h-3.5 w-3.5 text-slate-400" />
          <span className={`rounded-md px-1.5 py-0.5 text-xs font-semibold ${uptimeColor} ${uptimeBgColor}`}>
            {uptimeDisplay}
          </span>
        </div>

        {/* Response time */}
        <div className="flex items-center gap-1.5">
          <Zap className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-xs font-medium text-slate-600">
            {responseDisplay}
          </span>
        </div>

        {/* Last checked */}
        <div className="ml-auto flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-xs text-slate-500">
            {formatRelativeTime(site.lastCheckedAt)}
          </span>
        </div>
      </div>
    </button>
  )
}

export function SiteCardSkeleton() {
  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm animate-pulse">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="h-3 w-3 rounded-full bg-slate-200" />
          <div>
            <div className="h-4 w-32 rounded bg-slate-200" />
            <div className="mt-1.5 h-3 w-24 rounded bg-slate-100" />
          </div>
        </div>
        <div className="h-5 w-12 rounded-full bg-slate-100" />
      </div>
      <div className="mt-4 flex items-center gap-4 border-t border-slate-100 pt-4">
        <div className="h-5 w-14 rounded bg-slate-100" />
        <div className="h-4 w-12 rounded bg-slate-100" />
        <div className="ml-auto h-4 w-16 rounded bg-slate-100" />
      </div>
    </div>
  )
}
