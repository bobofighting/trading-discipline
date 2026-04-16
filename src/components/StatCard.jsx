export default function StatCard({ label, value, tone, mono, sub }) {
  const toneClass = tone || ''
  const monoClass = mono ? 'mono' : ''
  return (
    <div className="stat-card">
      <div className="stat-card-label">{label}</div>
      <div className={`stat-card-value ${toneClass} ${monoClass}`}>{value}</div>
      {sub && <div className="stat-card-sub">{sub}</div>}
    </div>
  )
}
