import { useState, useRef } from 'react'
import { extractListing, listingToRows } from '../lib/extract'
import { supabase } from '../lib/supabase'
import ExtractionTable from './ExtractionTable'

const TABS = [
  { id: 'paste', label: '📋 Paste Text', hint: 'Copy listing text from a website or PDF and paste below' },
  { id: 'pdf', label: '📄 Upload PDF', hint: 'Upload an agent PDF — works best with text-based (not scanned) PDFs' },
]

export default function ListingExtractor({ jobId, jobName }) {
  const [tab, setTab] = useState('paste')
  const [text, setText] = useState('')
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [results, setResults] = useState(null) // array of { rows, trNotes, promptVersion }
  const [currentIndex, setCurrentIndex] = useState(0)
  const fileRef = useRef()

  async function handleExtract() {
    setLoading(true)
    setError(null)
    setResults(null)

    try {
      let inputText = text

      if (tab === 'pdf' && file) {
        // Read PDF as text using FileReader — works for text-based PDFs
        inputText = await readFileText(file)
        if (!inputText || inputText.trim().length < 50) {
          throw new Error(
            'Could not extract text from this PDF — it may be image-based. Try copying and pasting the listing text manually instead.'
          )
        }
      }

      if (!inputText.trim()) {
        throw new Error('Please paste listing text or upload a PDF first.')
      }

      const data = await extractListing(inputText)

      // Build results array — one per listing found
      const extracted = (data.listings || [data]).map(listing => ({
        rows: listingToRows(listing),
        trNotes: data.tr_notes || '',
        promptVersion: data.prompt_version || 'v2',
      }))

      setResults(extracted)
      setCurrentIndex(0)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleSave(confirmedRows) {
    const record = { job_id: jobId }
    const current = results[currentIndex]

    confirmedRows.forEach(row => {
      if (row.key !== 'source_url') record[row.key] = row.value || null
    })

    record.tr_notes = current.trNotes
    record.prompt_version = current.promptVersion
    record.confidence_flags = Object.fromEntries(
      confirmedRows.map(r => [r.key, r.confidence])
    )

    const { error } = await supabase.from('listings').insert(record)
    if (error) throw new Error(error.message)
  }

  function handleDiscard() {
    setResults(null)
    setText('')
    setFile(null)
    setCurrentIndex(0)
  }

  function readFileText(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = e => resolve(e.target.result)
      reader.onerror = () => reject(new Error('Could not read file'))
      reader.readAsText(file)
    })
  }

  const currentResult = results?.[currentIndex]

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">

      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
          <span>Jobs</span>
          <span>/</span>
          <span className="text-slate-700 font-medium">{jobName || 'Untitled Job'}</span>
          <span>/</span>
          <span className="text-blue-700 font-medium">Extract Listing</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Extract Listing Data</h1>
        <p className="text-sm text-slate-500 mt-1">
          Paste listing text or upload an agent PDF — AI will extract and structure the data for your options list
        </p>
      </div>

      {/* Only show input if no results yet */}
      {!results && (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">

          {/* Tabs */}
          <div className="flex border-b border-slate-200">
            {TABS.map(t => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
                  tab === t.id
                    ? 'bg-white text-blue-900 border-b-2 border-blue-700'
                    : 'bg-slate-50 text-slate-500 hover:text-slate-700'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="p-6">
            {/* Hint */}
            <p className="text-xs text-slate-500 mb-4">
              {TABS.find(t => t.id === tab)?.hint}
            </p>

            {tab === 'paste' && (
              <textarea
                value={text}
                onChange={e => setText(e.target.value)}
                placeholder="Paste listing text here — from a website, email, or copied from a PDF..."
                rows={12}
                className="w-full px-4 py-3 text-sm border border-slate-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-blue-400 placeholder-slate-400 font-mono leading-relaxed"
              />
            )}

            {tab === 'pdf' && (
              <div
                onClick={() => fileRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors ${
                  file
                    ? 'border-blue-400 bg-blue-50'
                    : 'border-slate-300 hover:border-slate-400 hover:bg-slate-50'
                }`}
              >
                <input
                  ref={fileRef}
                  type="file"
                  accept=".pdf,.txt"
                  onChange={e => setFile(e.target.files[0])}
                  className="hidden"
                />
                {file ? (
                  <div>
                    <div className="text-3xl mb-2">📄</div>
                    <p className="text-sm font-medium text-blue-800">{file.name}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      {(file.size / 1024).toFixed(0)} KB — click to change
                    </p>
                  </div>
                ) : (
                  <div>
                    <div className="text-3xl mb-2">⬆</div>
                    <p className="text-sm font-medium text-slate-700">Click to upload PDF</p>
                    <p className="text-xs text-slate-500 mt-1">
                      Best results with text-based PDFs. Scanned PDFs may not extract correctly.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Warning for scanned PDFs */}
            {tab === 'pdf' && (
              <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800">
                <strong>Tip:</strong> If extraction returns mostly empty fields, the PDF is likely image-based.
                Switch to the Paste Text tab and copy the text from the PDF manually.
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                {error}
              </div>
            )}

            {/* Extract button */}
            <button
              onClick={handleExtract}
              disabled={loading || (tab === 'paste' && !text.trim()) || (tab === 'pdf' && !file)}
              className="mt-5 w-full py-3 bg-blue-900 text-white rounded-xl font-semibold text-sm hover:bg-blue-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <span className="animate-spin text-base">⟳</span>
                  Extracting — this takes 10–20 seconds…
                </>
              ) : (
                <>Extract Listing Data</>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Multiple listings nav */}
      {results && results.length > 1 && (
        <div className="flex items-center gap-2 mb-4">
          <span className="text-sm text-slate-600 font-medium">
            {results.length} listings found in document
          </span>
          <div className="flex gap-1 ml-auto">
            {results.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentIndex(i)}
                className={`px-3 py-1 text-xs rounded-lg font-medium ${
                  i === currentIndex
                    ? 'bg-blue-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Suite {i + 1}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Results table */}
      {currentResult && (
        <ExtractionTable
          rows={currentResult.rows}
          trNotes={currentResult.trNotes}
          onSave={handleSave}
          onDiscard={handleDiscard}
        />
      )}
    </div>
  )
}
