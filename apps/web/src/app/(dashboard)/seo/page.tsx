'use client'

import { useEffect, useState } from 'react'
import { Plus, UploadCloud, Search, ArrowUp, TrendingUp } from 'lucide-react'
import { api } from '@/lib/api'
import { TopBar } from '@/components/TopBar'
import { AddKeywordModal } from '@/components/seo/AddKeywordModal'
import { ImportCSVModal } from '@/components/seo/ImportCSVModal'
import { KeywordRow, KeywordWithRank, RankHistoryPoint } from '@/components/seo/KeywordRow'

export default function SeoDashboard() {
  const [keywords, setKeywords] = useState<KeywordWithRank[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [isImportModalOpen, setIsImportModalOpen] = useState(false)

  // Local state to store rank histories
  const [histories, setHistories] = useState<Record<string, RankHistoryPoint[]>>({})

  const fetchKeywords = async () => {
    try {
      setIsLoading(true)
      const res = await api.get<{ success: boolean; data: KeywordWithRank[] }>('/seo/keywords')
      setKeywords(res.data)

      // Fetch histories for all
      for (const kw of res.data) {
        api.get<{ success: boolean; data: RankHistoryPoint[] }>(`/seo/keywords/${kw.id}/history`)
          .then(hRes => {
            setHistories(prev => ({ ...prev, [kw.id]: hRes.data }))
          })
          .catch(console.error)
      }
    } catch (err) {
      console.error('Failed to fetch keywords', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchKeywords()
  }, [])

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/seo/keywords/${id}`)
      setKeywords(prev => prev.filter(k => k.id !== id))
    } catch (err) {
      console.error('Failed to delete keyword', err)
    }
  }

  const improvedCount = keywords.filter(k => k.change !== null && k.change < 0).length
  const top10Count = keywords.filter(k => k.currentPosition !== null && k.currentPosition <= 10).length

  return (
    <div className="flex h-screen bg-slate-50/50">
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopBar />
        <div className="flex-1 overflow-auto">
          <div className="max-w-7xl mx-auto p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">SEO Rank Tracker</h1>
                <p className="text-sm text-slate-500 mt-1">Monitor keyword rankings across search engines.</p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setIsImportModalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg bg-white border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 transition-colors"
                >
                  <UploadCloud className="h-4 w-4" /> Import CSV
                </button>
                <button
                  onClick={() => setIsAddModalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-all"
                >
                  <Plus className="h-4 w-4" /> Add Keyword
                </button>
              </div>
            </div>

            {/* Summary Bar */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <div className="flex items-center gap-3 text-slate-500 mb-2">
                  <Search className="h-5 w-5" />
                  <h3 className="text-sm font-medium">Keywords Tracked</h3>
                </div>
                <p className="text-3xl font-bold text-slate-900">{keywords.length}</p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <div className="flex items-center gap-3 text-indigo-500 mb-2">
                  <ArrowUp className="h-5 w-5" />
                  <h3 className="text-sm font-medium text-slate-700">Top 10 Rankings</h3>
                </div>
                <p className="text-3xl font-bold text-slate-900">{top10Count}</p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <div className="flex items-center gap-3 text-emerald-500 mb-2">
                  <TrendingUp className="h-5 w-5" />
                  <h3 className="text-sm font-medium text-slate-700">Improved This Week</h3>
                </div>
                <p className="text-3xl font-bold text-slate-900">{improvedCount}</p>
              </div>
            </div>

            {/* Table */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[800px]">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80">
                      <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Keyword</th>
                      <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Target URL</th>
                      <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Position</th>
                      <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Change</th>
                      <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Trend</th>
                      <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Last Checked</th>
                      <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {isLoading ? (
                      [...Array(5)].map((_, i) => (
                        <tr key={i} className="animate-pulse">
                          <td className="px-6 py-5"><div className="h-4 bg-slate-200 rounded w-3/4"></div></td>
                          <td className="px-6 py-5"><div className="h-4 bg-slate-200 rounded w-1/2"></div></td>
                          <td className="px-6 py-5"><div className="h-4 bg-slate-200 rounded w-8"></div></td>
                          <td className="px-6 py-5"><div className="h-4 bg-slate-200 rounded w-12"></div></td>
                          <td className="px-6 py-5"><div className="h-8 bg-slate-200 rounded w-24"></div></td>
                          <td className="px-6 py-5"><div className="h-4 bg-slate-200 rounded w-16"></div></td>
                          <td className="px-6 py-5"></td>
                        </tr>
                      ))
                    ) : keywords.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-6 py-12 text-center">
                          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400 mb-4">
                            <Search className="h-6 w-6" />
                          </div>
                          <h3 className="text-sm font-medium text-slate-900">No keywords tracked</h3>
                          <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">Start tracking your SEO performance by adding keywords or importing a CSV file.</p>
                          <button
                            onClick={() => setIsAddModalOpen(true)}
                            className="mt-6 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                          >
                            Add your first keyword &rarr;
                          </button>
                        </td>
                      </tr>
                    ) : (
                      keywords.map(kw => (
                        <KeywordRow
                          key={kw.id}
                          keyword={kw}
                          history={histories[kw.id] || []}
                          onDelete={handleDelete}
                        />
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </main>

      <AddKeywordModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onKeywordAdded={(newKw) => {
          setKeywords(prev => [newKw as unknown as KeywordWithRank, ...prev])
        }}
      />

      <ImportCSVModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImportComplete={fetchKeywords}
      />
    </div>
  )
}
