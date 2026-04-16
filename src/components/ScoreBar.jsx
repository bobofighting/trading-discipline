import { SCORE_DIMENSIONS } from '../constants/scoring'

export function ScoreBar({ label, value, max = 100 }) {
  const pct = Math.min(100, (Number(value) / max) * 100)
  return (
    <div className="score-bar-row">
      <span className="score-bar-label">{label}</span>
      <div className="score-bar-track">
        <div className="score-bar-fill" style={{ width: `${pct}%` }} />
      </div>
      <span className="score-bar-value">{value ?? '—'}</span>
    </div>
  )
}

export function ScoreDisplay({ scores, showTotal = true }) {
  if (!scores) return null
  let total = 0
  const rows = []
  for (const [key, dim] of Object.entries(SCORE_DIMENSIONS)) {
    const v = scores[key] || 0
    total += (v * dim.weight) / 100
    rows.push(
      <ScoreBar key={key} label={dim.label} value={v} max={100} />
    )
  }
  return (
    <div>
      <div style={{ marginBottom: 8 }}>{rows}</div>
      {showTotal && (
        <div className="score-total">
          <span className="score-total-label">综合评分</span>
          <span className="score-total-value">{Math.round(total)}</span>
          <span className="text-muted mono" style={{ fontSize: 11 }}>/ 100</span>
        </div>
      )}
    </div>
  )
}

// 输入式评分条（新建/关单时使用）
export function ScoreInput({ label, value, onChange, description }) {
  return (
    <div className="form-group">
      <label className="form-label">
        {label}
        {description && (
          <span
            className="text-muted"
            style={{ marginLeft: 8, textTransform: 'none', letterSpacing: 0 }}
          >
            {description}
          </span>
        )}
      </label>
      <div className="row">
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={value || 0}
          onChange={(e) => onChange(Number(e.target.value))}
          style={{ flex: 1, accentColor: 'var(--accent-amber)' }}
        />
        <span
          className="mono text-amber"
          style={{ minWidth: 50, textAlign: 'right', fontSize: 14 }}
        >
          {value || 0}
        </span>
      </div>
    </div>
  )
}
