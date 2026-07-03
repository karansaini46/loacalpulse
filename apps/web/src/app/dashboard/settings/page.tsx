'use client'

import { useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/api'
import { Settings as SettingsIcon, Loader2, Save, Globe, Clock, Building2, AlertCircle } from 'lucide-react'

interface OrgSettings {
  id: string
  name: string
  slug: string
  owner_id: string
  plan_tier: string
  created_at: string
  business_hours_start: string
  business_hours_end: string
  timezone: string
  booking_enabled: boolean
  average_appointment_revenue: number
}

const TIMEZONES = [
  'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
  'America/Toronto', 'Europe/London', 'Europe/Paris', 'Europe/Berlin',
  'Asia/Kolkata', 'Asia/Tokyo', 'Asia/Shanghai', 'Australia/Sydney',
  'Pacific/Auckland', 'UTC',
]

export default function SettingsPage() {
  const [settings, setSettings] = useState<OrgSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    name: '',
    timezone: 'UTC',
    business_hours_start: '09:00',
    business_hours_end: '18:00',
    booking_enabled: true,
    average_appointment_revenue: 50,
  })

  const [dangerAction, setDangerAction] = useState<'delete' | null>(null)
  const [confirmText, setConfirmText] = useState('')

  const fetchSettings = useCallback(async () => {
    try {
      const orgId = localStorage.getItem('localpulse_org_id')
      if (!orgId) return
      const data = await api.get<OrgSettings>(`/organizations/${orgId}`)
      setSettings(data)
      setFormData({
        name: data.name || '',
        timezone: data.timezone || 'UTC',
        business_hours_start: data.business_hours_start || '09:00',
        business_hours_end: data.business_hours_end || '18:00',
        booking_enabled: data.booking_enabled ?? true,
        average_appointment_revenue: data.average_appointment_revenue || 50,
      })
    } catch (err: unknown) {
      console.error('Failed to fetch settings:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchSettings()
  }, [fetchSettings])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    setSaving(true)

    try {
      await api.patch(`/organizations/${settings?.id}`, formData)
      setSuccess('Settings saved successfully')
      await fetchSettings()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
      </div>
    )
  }

  return (
    <div className="max-w-2xl space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Organization Settings</h1>
        <p className="mt-1 text-sm text-slate-500">Configure your organization preferences</p>
      </div>

      {/* Notifications */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}
      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">{success}</div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* General */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100">
              <Building2 className="h-5 w-5 text-slate-600" />
            </div>
            <h2 className="text-base font-semibold text-slate-900">General</h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Organization Name</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Organization Slug</label>
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-400">localpulse.io/book/</span>
                <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono text-slate-600">
                  {settings?.slug}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-400">Slug cannot be changed after creation</p>
            </div>
          </div>
        </div>

        {/* Timezone & Hours */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100">
              <Clock className="h-5 w-5 text-slate-600" />
            </div>
            <h2 className="text-base font-semibold text-slate-900">Time & Scheduling</h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Timezone</label>
              <div className="relative">
                <Globe className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <select
                  value={formData.timezone}
                  onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                  className="w-full appearance-none rounded-lg border border-slate-200 py-2.5 pl-10 pr-8 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  {TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>{tz.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Business Hours Start</label>
                <input
                  type="time"
                  value={formData.business_hours_start}
                  onChange={(e) => setFormData({ ...formData, business_hours_start: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Business Hours End</label>
                <input
                  type="time"
                  value={formData.business_hours_end}
                  onChange={(e) => setFormData({ ...formData, business_hours_end: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Booking Settings */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100">
              <SettingsIcon className="h-5 w-5 text-slate-600" />
            </div>
            <h2 className="text-base font-semibold text-slate-900">Booking Portal</h2>
          </div>

          <div className="space-y-4">
            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <p className="text-sm font-medium text-slate-700">Enable public booking</p>
                <p className="text-xs text-slate-400">Allow clients to book via your public link</p>
              </div>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, booking_enabled: !formData.booking_enabled })}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  formData.booking_enabled ? 'bg-indigo-600' : 'bg-slate-200'
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-sm ${
                  formData.booking_enabled ? 'translate-x-6' : 'translate-x-1'
                }`} />
              </button>
            </label>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Average Appointment Revenue ($)
              </label>
              <input
                type="number"
                min={0}
                step={1}
                value={formData.average_appointment_revenue}
                onChange={(e) => setFormData({ ...formData, average_appointment_revenue: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <p className="mt-1 text-xs text-slate-400">Used for no-show revenue impact calculations</p>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-700 transition-all disabled:opacity-70"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Settings
          </button>
        </div>
      </form>

      {/* Danger Zone */}
      <div className="rounded-xl border border-red-200 bg-red-50/50 p-6">
        <div className="flex items-center gap-3 mb-4">
          <AlertCircle className="h-5 w-5 text-red-500" />
          <h2 className="text-base font-semibold text-red-900">Danger Zone</h2>
        </div>
        <p className="text-sm text-red-700 mb-4">
          Deleting your organization will permanently remove all data including sites, keywords, reviews, and appointments. This action cannot be undone.
        </p>
        {dangerAction === 'delete' ? (
          <div className="space-y-3">
            <p className="text-sm text-red-700">
              Type <strong>{settings?.slug}</strong> to confirm deletion:
            </p>
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              className="w-full rounded-lg border border-red-300 px-3 py-2 text-sm focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
              placeholder={settings?.slug}
            />
            <div className="flex gap-3">
              <button
                disabled={confirmText !== settings?.slug}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Delete Organization
              </button>
              <button
                onClick={() => { setDangerAction(null); setConfirmText(''); }}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setDangerAction('delete')}
            className="rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
          >
            Delete Organization
          </button>
        )}
      </div>
    </div>
  )
}
