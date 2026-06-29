'use client'

import { useState } from 'react'
import { X, Globe, Loader2, AlertCircle, ArrowUpRight } from 'lucide-react'
import { api } from '@/lib/api'

interface AddSiteModalProps {
  isOpen: boolean
  onClose: () => void
  onSiteAdded: (site: Record<string, unknown>) => void
}

const CHECK_INTERVALS = [
  { value: 60, label: 'Every 1 minute' },
  { value: 300, label: 'Every 5 minutes' },
  { value: 900, label: 'Every 15 minutes' },
  { value: 1800, label: 'Every 30 minutes' },
  { value: 3600, label: 'Every 1 hour' },
]

export function AddSiteModal({ isOpen, onClose, onSiteAdded }: AddSiteModalProps) {
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [checkInterval, setCheckInterval] = useState(300)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<{ message: string; upgradeUrl?: string } | null>(null)

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)

    // Ensure URL has protocol
    let finalUrl = url.trim()
    if (!/^https?:\/\//i.test(finalUrl)) {
      finalUrl = `https://${finalUrl}`
    }

    try {
      const result = await api.post<{ success: boolean; data: Record<string, unknown>; error?: { code: string; message: string; upgradeUrl?: string } }>('/sites', {
        name: name.trim(),
        url: finalUrl,
        checkIntervalSeconds: checkInterval,
        uptimeEnabled: true,
        analyticsEnabled: false,
      })

      onSiteAdded(result.data as Record<string, unknown>)
      // Reset form
      setName('')
      setUrl('')
      setCheckInterval(300)
      onClose()
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create site'

      // Check for plan limit error
      if (errorMessage.includes('limit') || errorMessage.includes('Upgrade')) {
        setError({
          message: errorMessage,
          upgradeUrl: '/dashboard/billing',
        })
      } else {
        setError({ message: errorMessage })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose()
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm transition-opacity"
      onClick={handleBackdropClick}
      id="add-site-modal-backdrop"
    >
      <div className="relative w-full max-w-lg mx-4 rounded-2xl border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50">
              <Globe className="h-5 w-5 text-indigo-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Add Site</h2>
              <p className="text-xs text-slate-500">Start monitoring a new website</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
            id="add-site-modal-close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Error banner */}
          {error && (
            <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4">
              <AlertCircle className="h-5 w-5 shrink-0 text-red-500 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-red-800">{error.message}</p>
                {error.upgradeUrl && (
                  <a
                    href={error.upgradeUrl}
                    className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    Upgrade your plan
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Site Name */}
          <div>
            <label htmlFor="site-name" className="block text-sm font-medium text-slate-700 mb-1.5">
              Site Name
            </label>
            <input
              id="site-name"
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="My Awesome Site"
              className="block w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {/* URL */}
          <div>
            <label htmlFor="site-url" className="block text-sm font-medium text-slate-700 mb-1.5">
              URL
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-slate-400 pointer-events-none select-none">
                https://
              </span>
              <input
                id="site-url"
                type="text"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="example.com"
                className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-[4.5rem] pr-4 text-sm text-slate-900 placeholder-slate-400 shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <p className="mt-1 text-xs text-slate-500">We'll add https:// if you don't include a protocol</p>
          </div>

          {/* Check Interval */}
          <div>
            <label htmlFor="check-interval" className="block text-sm font-medium text-slate-700 mb-1.5">
              Check Interval
            </label>
            <select
              id="check-interval"
              value={checkInterval}
              onChange={(e) => setCheckInterval(Number(e.target.value))}
              className="block w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 appearance-none cursor-pointer"
            >
              {CHECK_INTERVALS.map((interval) => (
                <option key={interval.value} value={interval.value}>
                  {interval.label}
                </option>
              ))}
            </select>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
              id="add-site-cancel"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !name.trim() || !url.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
              id="add-site-submit"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Adding...
                </>
              ) : (
                'Add Site'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
