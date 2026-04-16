import { useEffect, useState } from 'react'
import { loadTrades } from '../utils/storage'
import { SCORE_DIMENSIONS } from '../constants/scoring'
import { computeStreak, formatPnL } from '../utils/helpers'
import StatCard from '../components/StatCard'
import { ScoreBar } from '../components/ScoreBar'
import {
  XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, ReferenceLine, Area, AreaChart,
} from 'recharts'

export default function Statistics() {
  const [trades, setTrades] = useState([])

  useEffect(() => {
    loadTrades().then(setTrades)
  }, [])

  const closed = trades.filter((t) => t.status === '已结束')

  if (closed.length === 0) {
    return (
      <div>
        <header className="page-header">
          <div className="page-header-meta">
            <div className="page-header-kicker">Statistics · 统计分析</div>
            <h1>数据分析</h1>
          </div>
        </header>
        <div className="empty-state">至少需要 1 笔已结束的交易才能生成统计</div>
      </div>
    )
  }

  const total = closed.length
  const wins = closed.filter((t) => t.result === '盈利').length
  const losses = closed.filter((t) => t.result === '亏损').length
  const breakevens = closed.filter((t) => t.result === '打平').length
  const totalPnL = closed.reduce((s, t) => s + (Number(t.pnl) || 0), 0)
  const avgPnL = totalPnL / total
  const winPnL = closed.filter((t) => t.result === '盈利').reduce((s, t) => s + (Number(t.pnl) || 0), 0)
  const lossPnL = closed.filter((t) => t.result === '亏损').reduce((s, t) => s + (Number(t.pnl) || 0), 0)
  const avgWin = wins > 0 ? winPnL / wins : 0
  const avgLoss = losses > 0 ? Math.abs(lossPnL / losses) : 0
  const profitFactor = avgLoss > 0 ? (avgWin / avgLoss).toFixed(2) : '—'
  const winRate = Math.round((wins / total) * 100)

  const { maxWin, maxLoss } = computeStreak(closed)

  // Equity curve data
  const sorted = [...closed].sort((a, b) => (a.exit_time || '').localeCompare(b.exit_time || ''))
  let cumulative = 0
  const equityData = sorted.map((t, i) => {
    cumulative += Number(t.pnl) || 0
    return {
      index: i + 1,
      date: t.exit_time?.slice(5, 10),
      pnl: Number(t.pnl) || 0,
      cumulative: Number(cumulative.toFixed(2)),
    }
  })

  // Score stats
  const scored = closed.filter((t) => t.scores)
  const avgScore = scored.length > 0
    ? Math.round(scored.reduce((s, t) => s + (t.total_score || 0), 0) / scored.length)
    : 0

  const dimAvgs = {}
  for (const [key, dim] of Object.entries(SCORE_DIMENSIONS)) {
    const vals = scored.map((t) => t.scores[key] || 0).filter((v) => v > 0)
    dimAvgs[dim.label] = vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : 0
  }

  // 高分但亏损 / 低分但盈利
  const goodProcessBadResult = scored.filter((t) => (t.total_score || 0) >= 70 && t.result === '亏损')
  const badProcessGoodResult = scored.filter((t) => (t.total_score || 0) < 50 && t.result === '盈利')

  // 系统分组
  const systemStats = {}
  for (const t of closed) {
    const key = t.subsystem || '未知'
    if (!systemStats[key]) {
      systemStats[key] = { total: 0, wins: 0, losses: 0, pnl: 0, scores: [] }
    }
    systemStats[key].total++
    if (t.result === '盈利') systemStats[key].wins++
    if (t.result === '亏损') systemStats[key].losses++
    systemStats[key].pnl += Number(t.pnl) || 0
    if (t.total_score) systemStats[key].scores.push(t.total_score)
  }

  // 顺势 vs 逆势
  const alignmentStats = {}
  for (const a of ['顺势', '逆势']) {
    const subset = closed.filter((t) => t.trend_alignment === a)
    if (subset.length > 0) {
      const w = subset.filter((t) => t.result === '盈利').length
      const p = subset.reduce((s, t) => s + (Number(t.pnl) || 0), 0)
      alignmentStats[a] = {
        total: subset.length,
        winRate: Math.round((w / subset.length) * 100),
        pnl: p,
      }
    }
  }

  return (
    <div>
      <header className="page-header">
        <div className="page-header-meta">
          <div className="page-header-kicker">Statistics · 统计分析</div>
          <h1>数据分析</h1>
          <div className="page-header-desc">
            基于 <span className="mono text-amber">{total}</span> 笔已结束交易
          </div>
        </div>
      </header>

      {/* 总体统计 */}
      <section className="section">
        <h2 className="section-title">总体</h2>
        <div className="stats-grid">
          <StatCard label="总交易" value={total} mono />
          <StatCard label="胜率" value={`${winRate}%`} tone="amber" />
          <StatCard
            label="总盈亏"
            value={formatPnL(totalPnL)}
            tone={totalPnL > 0 ? 'win' : totalPnL < 0 ? 'loss' : 'neutral'}
            mono
          />
          <StatCard
            label="平均每笔"
            value={formatPnL(avgPnL)}
            tone={avgPnL > 0 ? 'win' : avgPnL < 0 ? 'loss' : 'neutral'}
            mono
          />
          <StatCard label="盈利 / 亏损" value={`${wins} / ${losses}`} mono />
          <StatCard label="打平" value={breakevens} mono />
          <StatCard label="盈亏比" value={profitFactor} tone="amber" mono sub="Avg Win / Avg Loss" />
          <StatCard label="最大连胜 / 连亏" value={`${maxWin} / ${maxLoss}`} mono />
        </div>
      </section>

      {/* 权益曲线 */}
      <section className="section">
        <h2 className="section-title">权益曲线</h2>
        <div className="card">
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={equityData}>
              <defs>
                <linearGradient id="eqFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#26262c" />
              <XAxis
                dataKey="index"
                stroke="#6a6a74"
                tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono' }}
              />
              <YAxis
                stroke="#6a6a74"
                tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono' }}
              />
              <Tooltip
                contentStyle={{
                  background: '#1a1a1e',
                  border: '1px solid #34343c',
                  borderRadius: 8,
                  fontFamily: 'IBM Plex Mono',
                  fontSize: 12,
                }}
                labelStyle={{ color: '#a8a8b4' }}
              />
              <ReferenceLine y={0} stroke="#4a4a54" strokeDasharray="3 3" />
              <Area
                type="monotone"
                dataKey="cumulative"
                stroke="#f59e0b"
                strokeWidth={2}
                fill="url(#eqFill)"
                name="累计盈亏"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 评分统计 */}
      {scored.length > 0 && (
        <section className="section">
          <h2 className="section-title">评分分析</h2>
          <div className="card">
            <div className="row-between mb-4">
              <div>
                <div className="card-title" style={{ marginBottom: 4 }}>平均综合评分</div>
                <div
                  className="mono"
                  style={{
                    fontSize: 36, fontWeight: 300,
                    fontFamily: 'var(--font-display)', color: 'var(--text-primary)',
                  }}
                >
                  {avgScore} <span className="text-muted" style={{ fontSize: 16 }}>/ 100</span>
                </div>
              </div>
              <div className="text-muted mono" style={{ fontSize: 11 }}>
                共 {scored.length} 笔有评分
              </div>
            </div>

            <div>
              {Object.entries(dimAvgs).map(([label, avg]) => (
                <ScoreBar key={label} label={label} value={Number(avg.toFixed(1))} />
              ))}
            </div>

            <div className="mt-4">
              {goodProcessBadResult.length > 0 && (
                <div className="banner banner-success mb-2">
                  <div className="banner-body">
                    <span className="mono">{goodProcessBadResult.length}</span> 笔高评分但亏损 — 执行到位，不必沮丧，继续保持
                  </div>
                </div>
              )}
              {badProcessGoodResult.length > 0 && (
                <div className="banner banner-amber">
                  <div className="banner-body">
                    <span className="mono">{badProcessGoodResult.length}</span> 笔低评分但盈利 — 侥幸获利，需要警惕，长期会亏钱
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 按策略分组 */}
      <section className="section">
        <h2 className="section-title">按策略</h2>
        <div className="card">
          {Object.entries(systemStats).map(([sub, s]) => {
            const wr = Math.round((s.wins / s.total) * 100)
            const avgSc = s.scores.length > 0 ? Math.round(s.scores.reduce((a, b) => a + b, 0) / s.scores.length) : 0
            return (
              <div key={sub} className="detail-field" style={{ gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr' }}>
                <span style={{ fontSize: 13, color: 'var(--text-primary)' }}>{sub}</span>
                <span className="detail-field-value">{s.total} 笔</span>
                <span className="detail-field-value">{wr}% 胜</span>
                <span
                  className={`detail-field-value ${s.pnl > 0 ? 'text-win' : s.pnl < 0 ? 'text-loss' : ''}`}
                  style={{ color: s.pnl > 0 ? 'var(--color-win)' : s.pnl < 0 ? 'var(--color-loss)' : '' }}
                >
                  {formatPnL(s.pnl)}
                </span>
                <span className="detail-field-value text-muted">评分 {avgSc || '—'}</span>
              </div>
            )
          })}
        </div>
      </section>

      {/* 顺势 vs 逆势 */}
      {Object.keys(alignmentStats).length > 0 && (
        <section className="section">
          <h2 className="section-title">顺势 vs 逆势</h2>
          <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
            {Object.entries(alignmentStats).map(([key, s]) => (
              <div key={key} className="card">
                <div className="card-title">{key}</div>
                <div className="detail-field">
                  <span className="detail-field-label">总笔数</span>
                  <span className="detail-field-value">{s.total}</span>
                </div>
                <div className="detail-field">
                  <span className="detail-field-label">胜率</span>
                  <span className="detail-field-value">{s.winRate}%</span>
                </div>
                <div className="detail-field">
                  <span className="detail-field-label">总盈亏</span>
                  <span
                    className="detail-field-value"
                    style={{ color: s.pnl > 0 ? 'var(--color-win)' : s.pnl < 0 ? 'var(--color-loss)' : '' }}
                  >
                    {formatPnL(s.pnl)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
