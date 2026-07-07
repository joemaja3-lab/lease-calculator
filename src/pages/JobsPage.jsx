import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import ListingExtractor from '../components/ListingExtractor'

export default function JobsPage() {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [newClient, setNewClient] = useState('')
  const [newSearch, setNewSearch] = useState('')
  const [activeJob, setActiveJob] = useState(null)
  const [showNew, setShowNew] = useState(false)

  useEffect(() => {
    fetchJobs()
  }, [])

  async function fetchJobs() {
    setLoading(true)
    const { data, error } = await supabase
      .from('jobs')
      .select('*, listings(count)')
      .order('created_at', { ascending: false })

    if (!error) setJobs(data || [])
    setLoading(false)
  }

  async function createJob() {
    if (!newClient.trim()) return
    setCreating(true)
    const { data, error } = await supabase
      .from('jobs')
      .insert({ client_name: newClient.trim(), search_name: newSearch.trim() || null })
      .select()
      .single()

    if (!error && data) {
      setJobs(prev => [data, ...prev])
      setActiveJob(data)
      setNewClient('')
      setNewSearch('')
      setShowNew(false)
    }
    setCreating(false)
  }

  // If a job is active, show the extractor
  if (activeJob) {
    return (
      <div>
        <div className="bg-white border-b border-slate-200 px-6 py-3 flex items-center gap-3">
          <button
            onClick={() => setActiveJob(null)}
            className="text-sm text-slate-500 hover:text-slate-800 flex items-center gap-1"
          >
            ← Back to Jobs
          </button>
        </div>
        <ListingExtractor jobId={activeJob.id} jobName={`${activeJob.client_name}${activeJob.search_name ? ' — ' + activeJob.search_name : ''}`} />
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Jobs</h1>
          <p className="text-sm text-slate-500 mt-0.5">One job per client search</p>
        </div>
        <button
          onClick={() => setShowNew(true)}
          className="px-4 py-2 bg-blue-900 text-white text-sm font-medium rounded-xl hover:bg-blue-800"
        >
          + New Job
        </button>
      </div>

      {/* New job form */}
      {showNew && (
        <div className="mb-6 p-5 bg-blue-50 border border-blue-200 rounded-2xl">
          <h3 className="text-sm font-semibold text-slate-800 mb-3">New Job</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Client name *</label>
              <input
                type="text"
                value={newClient}
                onChange={e => setNewClient(e.target.value)}
                placeholder="e.g. Nestlé Australia"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-300"
                onKeyDown={e => e.key === 'Enter' && createJob()}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Search name (optional)</label>
              <input
                type="text"
                value={newSearch}
                onChange={e => setNewSearch(e.target.value)}
                placeholder="e.g. North Sydney 500–800sqm"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-300"
                onKeyDown={e => e.key === 'Enter' && createJob()}
              />
            </div>
            <div className="flex gap-2 pt-1">
              <button
                onClick={createJob}
                disabled={creating || !newClient.trim()}
                className="px-4 py-2 bg-blue-900 text-white text-sm rounded-lg hover:bg-blue-800 disabled:opacity-50"
              >
                {creating ? 'Creating…' : 'Create Job'}
              </button>
              <button
                onClick={() => setShowNew(false)}
                className="px-4 py-2 text-sm text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Jobs list */}
      {loading ? (
        <div className="text-center py-12 text-slate-400 text-sm">Loading jobs…</div>
      ) : jobs.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <div className="text-4xl mb-3">📁</div>
          <p className="text-sm">No jobs yet — create one to start extracting listings</p>
        </div>
      ) : (
        <div className="space-y-2">
          {jobs.map(job => (
            <button
              key={job.id}
              onClick={() => setActiveJob(job)}
              className="w-full text-left p-4 bg-white border border-slate-200 rounded-xl hover:border-blue-300 hover:shadow-sm transition-all group"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-slate-800 group-hover:text-blue-900 text-sm">
                    {job.client_name}
                  </p>
                  {job.search_name && (
                    <p className="text-xs text-slate-500 mt-0.5">{job.search_name}</p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-400">
                    {job.listings?.[0]?.count ?? 0} listing{job.listings?.[0]?.count !== 1 ? 's' : ''}
                  </span>
                  <span className="text-slate-300 group-hover:text-blue-400">→</span>
                </div>
              </div>
              <p className="text-xs text-slate-400 mt-2">
                Created {new Date(job.created_at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' })}
              </p>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
