'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Plus, Activity, RefreshCw, Wifi, WifiOff } from 'lucide-react'
import { api } from '@/lib/api'
import { SiteCard, SiteCardSkeleton } from '@/components/uptime/SiteCard'
import { AddSiteModal } from '@/components/uptime/AddSiteModal'
import type { SiteWithStatus } from '@localpulse/shared'

type Toast = { id: number; message: string; type: 'error' | 'success' }

export default function UptimePage() {
  const [sites, setSites] = useState<SiteWithStatus[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [isPolling, setIsPolling] = useState(false)
  const toastIdRef = useRef(0)

  const addToast = useCallback((message: string, type: 'error' | 'success') => {
    const id = ++toastIdRef.current
    setToasts((prev) => [...prev, { id, message, type }])
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 5000)
  }, [])

  const fetchSites = useCallback(async (showLoading = false) => {
    if (showLoading) setIsLoading(true)
    try {
      const result = await api.get<{ success: boolean; data: SiteWithStatus[] }>('/sites')
      setSites(result.data)
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Failed to fetch sites', 'error')
    } finally {
      if (showLoading) setIsLoading(false)
      setIsPolling(false)
    }
  }, [addToast])

  useEffect(() => { fetchSites(true) }, [fetchSites])

  useEffect(() => {
    const interval = setInterval(() => { setIsPolling(true); fetchSites(false) }, 30_000)
    return () => clearInterval(interval)
  }, [fetchSites])

  const handleSiteAdded = (newSite: Record<string, unknown>) => {
    const s: SiteWithStatus = {
      id: (newSite.id as string) || '',
      organizationId: (newSite.organization_id as string) || '',
      name: (newSite.name as string) || '',
      url: (newSite.url as string) || '',
      isActive: true, uptimeEnabled: true, analyticsEnabled: false,
      checkIntervalSeconds: (newSite.check_interval_seconds as number) || 300,
      lastStatus: null, lastCheckedAt: null,
      createdAt: (newSite.created_at as string) || new Date().toISOString(),
      updatedAt: (newSite.updated_at as string) || new Date().toISOString(),
      uptimePercentage: null, responseTimeMs: null,
    }
    setSites((prev) => [s, ...prev])
    addToast('Site added! First check is running...', 'success')
  }

  const upCount = sites.filter((s) => s.lastStatus === 'up').length
  const downCount = sites.filter((s) => s.lastStatus === 'down').length

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Uptime Monitor</h1>
          <p className="mt-1 text-sm text-slate-500">Monitor your websites and get notified when they go down.</p>
        </div>
        <div className="flex items-center gap-3">
          {isPolling && <RefreshCw className="h-4 w-4 animate-spin text-slate-400" />}
          <button onClick={() => setIsModalOpen(true)} id="add-site-button"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 hover:shadow-md">
            <Plus className="h-4 w-4" /> Add Site
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <SiteCardSkeleton key={i} />)}
        </div>
      ) : sites.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-white px-6 py-16">
          <div className="relative">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-indigo-50">
              <Activity className="h-10 w-10 text-indigo-500" />
            </div>
            <span className="absolute -inset-2 animate-ping rounded-2xl bg-indigo-100 opacity-20" />
          </div>
          <h3 className="mt-6 text-lg font-semibold text-slate-900">Monitor your first site</h3>
          <p className="mt-2 max-w-sm text-center text-sm text-slate-500">Add a website to start monitoring its uptime, response times, and get instant alerts when it goes down.</p>
          <button onClick={() => setIsModalOpen(true)} id="empty-state-add-site"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2">
            <Plus className="h-4 w-4" /> Add Your First Site
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-6 rounded-xl border border-slate-200 bg-white px-6 py-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50"><Activity className="h-4 w-4 text-slate-500" /></div>
              <div><p className="text-xs text-slate-500">Total Sites</p><p className="text-sm font-bold text-slate-900">{sites.length}</p></div>
            </div>
            <div className="h-8 w-px bg-slate-200" />
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50"><Wifi className="h-4 w-4 text-emerald-500" /></div>
              <div><p className="text-xs text-slate-500">Online</p><p className="text-sm font-bold text-emerald-600">{upCount}</p></div>
            </div>
            <div className="h-8 w-px bg-slate-200" />
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50"><WifiOff className="h-4 w-4 text-red-500" /></div>
              <div><p className="text-xs text-slate-500">Down</p><p className="text-sm font-bold text-red-600">{downCount}</p></div>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sites.map((site) => <SiteCard key={site.id} site={site} />)}
          </div>
        </>
      )}

      <AddSiteModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onSiteAdded={handleSiteAdded} />

      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
        {toasts.map((toast) => (
          <div key={toast.id} className={`rounded-lg px-4 py-3 text-sm font-medium shadow-lg ${toast.type === 'error' ? 'bg-red-600 text-white' : 'bg-emerald-600 text-white'}`}>
            {toast.message}
          </div>
        ))}
      </div>
    </div>
  )
}
