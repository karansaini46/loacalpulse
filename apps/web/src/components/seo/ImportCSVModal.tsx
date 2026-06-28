'use client'

import { useState } from 'react'
import { X, Upload, Loader2, AlertCircle, FileText } from 'lucide-react'
import { api } from '@/lib/api'

interface ImportCSVModalProps {
  isOpen: boolean
  onClose: () => void
  onImportComplete: () => void
}

export function ImportCSVModal({ isOpen, onClose, onImportComplete }: ImportCSVModalProps) {
  const [text, setText] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  if (!isOpen) return null

  const handleImport = async () => {
    setError(null)
    setIsSubmitting(true)
    
    try {
      const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0)
      if (lines.length === 0) {
        throw new Error('No keywords found to import')
      }
      if (lines.length > 100) {
        throw new Error('Cannot import more than 100 keywords at a time')
      }

      const keywordsToImport = lines.map(line => {
        const parts = line.split(',')
        const keyword = parts[0].trim()
        const targetUrl = parts.length > 1 ? parts[1].trim() : ''
        return { keyword, targetUrl, countryCode: 'US', language: 'en' }
      })

      await api.post<{ success: boolean; data: Record<string, unknown> }>('/seo/keywords/import', {
        keywords: keywordsToImport
      })

      onImportComplete()
      setText('')
      onClose()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to import keywords'
      setError(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm transition-opacity"
      onClick={handleBackdropClick}
    >
      <div className="relative w-full max-w-lg mx-4 rounded-2xl border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50">
              <Upload className="h-5 w-5 text-indigo-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Import CSV</h2>
              <p className="text-xs text-slate-500">Add up to 100 keywords at once</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {error && (
            <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4">
              <AlertCircle className="h-5 w-5 shrink-0 text-red-500 mt-0.5" />
              <p className="text-sm font-medium text-red-800">{error}</p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Paste CSV Data</label>
            <p className="text-xs text-slate-500 mb-3">Format: <code>keyword, optional_target_url</code> (one per line)</p>
            <textarea
              rows={8}
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder="coffee shop near me, https://example.com&#10;best espresso beans"
              className="block w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder-slate-400 shadow-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none resize-none font-mono"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              onClick={onClose}
              className="rounded-lg px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleImport}
              disabled={isSubmitting || !text.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Importing...</>
              ) : (
                <><FileText className="h-4 w-4" /> Import Keywords</>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
