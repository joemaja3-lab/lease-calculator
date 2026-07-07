export default function ConfidenceBadge({ level }) {
  const isHigh = level === 'High'
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold tracking-wide ${
        isHigh
          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
          : 'bg-amber-100 text-amber-800 border border-amber-200'
      }`}
    >
      {isHigh ? '✓ High' : '⚠ Low'}
    </span>
  )
}
