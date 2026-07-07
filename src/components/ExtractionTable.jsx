import { useState } from 'react'
import ConfidenceBadge from './ConfidenceBadge'

export default function ExtractionTable({ rows: initialRows, trNotes, onSave, onDiscard }) {
  const [rows, setRows] = useState(initialRows)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const lowCount = rows.filter(r => r.confidence === 'Low').length

  function updateValue(index, value) {
    setRows(prev =>
      prev.map((r, i) => (i === index ? { ...r, value, edited: true } : r))
    )
  }

  async function handleSave() {
    setSaving(true)
    try {
      await onSave(rows)
      setSaved(true)
    } catch (e) {
      alert('Save failed: ' + e.message)
    } finally {
      setSaving(false)
    }
  }

  if (saved) {
    return (
      <div className="mt-6 p-6 bg-emerald-50 border border-emerald-200 rounded-xl text-center">
        <div className="text-3xl mb-2">✓</div>
        <p className="text-emerald-800 font-semibold text-lg">Listing saved to job</p>
        <button
          onClick={onDiscard}
          className="mt-4 px-4 py-2 bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 text-sm"
        >
          Extract another listing
        </button>
      </div>
    )
  }

  return (
    <div className="mt-6">
      {/* Header bar */}
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-base font-semibold text-slate-800">Extraction Results</h3>
          {lowCount > 0 && (
            <p className="text-xs text-amber-700 mt-0.5">
              ⚠ {lowCount} field{lowCount > 1 ? 's' : ''} flagged Low confidence — verify before saving
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <button
            onClick={onDiscard}
            className="px-3 py-1.5 text-sm text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Discard
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-1.5 text-sm bg-blue-900 text-white rounded-lg hover:bg-blue-800 disabled:opacity-50 font-medium"
          >
            {saving ? 'Saving…' : 'Save to Job'}
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-800 text-white">
              <th className="px-4 py-2.5 text-left font-medium text-xs tracking-wider w-48">Field</th>
              <th className="px-4 py-2.5 text-left font-medium text-xs tracking-wider">Value</th>
              <th className="px-4 py-2.5 text-center font-medium text-xs tracking-wider w-28">Confidence</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row, i) => (
              <tr
                key={row.key}
                className={`${
                  row.confidence === 'Low'
                    ? 'bg-amber-50'
                    : i % 2 === 0
                    ? 'bg-white'
                    : 'bg-slate-50'
                } hover:bg-blue-50 transition-colors`}
              >
                <td className="px-4 py-2 font-medium text-slate-700 text-xs whitespace-nowrap">
                  {row.label}
                </td>
                <td className="px-4 py-2">
                  <input
                    type="text"
                    value={row.value}
                    onChange={e => updateValue(i, e.target.value)}
                    placeholder="Not stated"
                    className={`w-full px-2 py-1 text-sm rounded border transition-colors focus:outline-none focus:ring-1 focus:ring-blue-400 ${
                      row.edited
                        ? 'border-blue-300 bg-blue-50'
                        : row.value === 'Not stated' || row.value === ''
                        ? 'border-slate-200 bg-slate-50 text-slate-400 italic'
                        : 'border-transparent bg-transparent hover:border-slate-200'
                    }`}
                  />
                </td>
                <td className="px-4 py-2 text-center">
                  <ConfidenceBadge level={row.confidence} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* TR Notes */}
      {trNotes && (
        <div className="mt-4 p-4 bg-blue-50 border-l-4 border-blue-700 rounded-r-lg">
          <p className="text-xs font-semibold text-blue-900 mb-1 uppercase tracking-wider">TR Notes</p>
          <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">{trNotes}</p>
        </div>
      )}
    </div>
  )
}
