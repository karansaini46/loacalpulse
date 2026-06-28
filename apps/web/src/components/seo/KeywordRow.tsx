'use client'

import { Trash2, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { LineChart, Line, ResponsiveContainer, YAxis } from 'recharts'

export interface KeywordWithRank {
  id: string
  keyword: string
  target_url: string
  country_code: string
  language: string
  currentPosition: number | null
  previousPosition: number | null
  change: number | null
  lastCheckedAt: string | null
}

export interface RankHistoryPoint {
  id: string
  position: number | null
  checked_at: string
}

interface KeywordRowProps {
  keyword: KeywordWithRank
  history: RankHistoryPoint[]
  onDelete: (id: string) => void
}

export function KeywordRow({ keyword, history, onDelete }: KeywordRowProps) {
  // We want to invert the Y-axis so 1 is at the top
  const chartData = history.map((h, i) => ({
    index: i,
    position: h.position ?? 100, // if no rank, pretend 100
  }))

  const timeAgo = (dateStr: string) => {
    const d = new Date(dateStr)
    const now = new Date()
    const diffMs = now.getTime() - d.getTime()
    const diffMins = Math.round(diffMs / 60000)
    if (diffMins < 60) return `${diffMins}m ago`
    const diffHrs = Math.round(diffMins / 60)
    if (diffHrs < 24) return `${diffHrs}h ago`
    return d.toLocaleDateString()
  }

  return (
    <tr className="hover:bg-slate-50 transition-colors group border-b border-slate-100 last:border-0">
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="flex flex-col">
          <span className="text-sm font-semibold text-slate-900">{keyword.keyword}</span>
          <span className="text-xs text-slate-500 uppercase">{keyword.country_code} • {keyword.language}</span>
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        {keyword.target_url ? (
          <span className="text-sm text-slate-600 truncate max-w-[200px] block" title={keyword.target_url}>
            {keyword.target_url}
          </span>
        ) : (
          <span className="text-sm text-slate-400">—</span>
        )}
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <span className="text-sm font-semibold text-slate-900">
          {keyword.currentPosition ? `#${keyword.currentPosition}` : '-'}
        </span>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        {keyword.change !== null ? (
          <div className="flex items-center gap-1.5">
            {keyword.change < 0 ? (
              <>
                <TrendingUp className="h-4 w-4 text-emerald-500" />
                <span className="text-sm font-medium text-emerald-600">{Math.abs(keyword.change)}</span>
              </>
            ) : keyword.change > 0 ? (
              <>
                <TrendingDown className="h-4 w-4 text-red-500" />
                <span className="text-sm font-medium text-red-600">{keyword.change}</span>
              </>
            ) : (
              <>
                <Minus className="h-4 w-4 text-slate-400" />
                <span className="text-sm font-medium text-slate-500">—</span>
              </>
            )}
          </div>
        ) : (
          <span className="text-sm text-slate-400">—</span>
        )}
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="h-8 w-24">
          {chartData.length > 1 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <YAxis domain={['dataMin', 'dataMax']} reversed hide />
                <Line
                  type="monotone"
                  dataKey="position"
                  stroke="#6366f1"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <span className="text-xs text-slate-400 flex items-center h-full">No history</span>
          )}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <span className="text-sm text-slate-500">
          {keyword.lastCheckedAt
            ? timeAgo(keyword.lastCheckedAt)
            : 'Never'}
        </span>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
        <button
          onClick={() => {
            if (window.confirm('Are you sure you want to delete this keyword?')) {
              onDelete(keyword.id)
            }
          }}
          className="text-slate-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity p-2 rounded hover:bg-red-50"
          title="Delete keyword"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </td>
    </tr>
  )
}
