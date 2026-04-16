import { useEffect, useState } from 'react'
import { loadTrades, downloadCSV } from '../utils/storage'
import { formatPnL, pnlClass } from '../utils/helpers'
import { ScoreDisplay } from '../components/ScoreBar'
import Screenshot from '../components/Screenshot'
import { Download, ChevronDown, ChevronRight } from 'lucide-react'

const RESULT_FILTERS = ['盈利', '亏损', '打平']
const TYPE_FILTERS = ['Swing', 'Scalp']
const SORT_OPTIONS = [
  { key: 'time-desc', label: '时间（最新优先）' },
  { key: 'time-asc', label: '时间（最早优先）' },
  { key: 'score-desc', label: '评分（高到低）' },
  { key: 'score-asc', label: '评分（低到高）' },
  { key: 'pnl-desc', label: '盈亏（高到低）' },
  { key: 'pnl-asc', label: '盈亏（低到高）' },
]

export default function TradeHistory() {
  const [trades, setTrades] = useState([])
  const [filterResult, setFilterResult] = useState([...RESULT_FILTERS])
  const [filterType, setFilterType] = useState([...TYPE_FILTERS])
  const [sortBy, setSortBy] = useState('time-desc')
  const [expanded, setExpanded] = useState({})

  useEffect(() => {
    loadTrades().then(setTrades)
  }, [])

  const closed = trades.filter((t) => t.status === '已结束')

  let filtered = closed
    .filter((t) => filterResult.includes(t.result))
    .filter((t) => filterType.includes(t.trade_type))

  filtered = [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'time-desc': return (b.exit_time || '').localeCompare(a.exit_time || '')
      case 'time-asc': return (a.exit_time || '').localeCompare(b.exit_time || '')
      case 'score-desc': return (b.total_score || 0) - (a.total_score || 0)
      case 'score-asc': return (a.total_score || 0) - (b.total_score || 0)
      case 'pnl-desc': return (b.pnl || 0) - (a.pnl || 0)
      case 'pnl-asc': return (a.pnl || 0) - (b.pnl || 0)
      default: return 0
    }
  })

  const toggleFilter = (list, setList, val) => {
    setList(list.includes(val) ? list.filter((v) => v !== val) : [...list, val])
  }

  return (
    <div>
      <header className="page-header">
        <div className="page-header-meta">
          <div className="page-header-kicker">Trade History · 交易记录</div>
          <h1>历史交易</h1>
          <div className="page-header-desc">
            共 <span className="mono text-amber">{filtered.length}</span> 条记录
            （总计 <span className="mono">{closed.length}</span> 笔）
          </div>
        </div>
        <div className="page-header-actions">
          <button
            className="btn"
            onClick={() => downloadCSV(filtered)}
            disabled={filtered.length === 0}
          >
            <Download size={14} /> 导出 CSV
          </button>
        </div>
      </header>

      {closed.length === 0 ? (
        <div className="empty-state">暂无已结束的交易记录</div>
      ) : (
        <>
          <div className="card mb-5">
            <div className="card-title">筛选与排序</div>

            <div className="form-group">
              <div className="form-label">按结果</div>
              <div className="chip-group">
                {RESULT_FILTERS.map((r) => (
                  <button
                    key={r}
                    className={`chip ${filterResult.includes(r) ? 'active' : ''}`}
                    onClick={() => toggleFilter(filterResult, setFilterResult, r)}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <div className="form-label">按类型</div>
              <div className="chip-group">
                {TYPE_FILTERS.map((t) => (
                  <button
                    key={t}
                    className={`chip ${filterType.includes(t) ? 'active' : ''}`}
                    onClick={() => toggleFilter(filterType, setFilterType, t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">排序方式</label>
              <select
                className="form-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                style={{ maxWidth: 280 }}
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.key} value={o.key}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>

          {filtered.map((t) => (
            <TradeRow
              key={t.id}
              trade={t}
              expanded={!!expanded[t.id]}
              onToggle={() => setExpanded({ ...expanded, [t.id]: !expanded[t.id] })}
            />
          ))}
        </>
      )}
    </div>
  )
}

function TradeRow({ trade, expanded, onToggle }) {
  const pnl = Number(trade.pnl) || 0

  return (
    <div className={`trade-row ${expanded ? 'expanded' : ''}`}>
      <div className="trade-row-summary" onClick={onToggle}>
        <span className="text-muted">
          {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </span>
        <span className="trade-row-name">
          <span className="trade-row-date">{trade.date}</span>
          {' · '}
          {trade.direction} · {trade.subsystem}
          {trade.instrument && <span className="text-muted"> · {trade.instrument}</span>}
        </span>
        <span className="trade-row-score">评分 {trade.total_score ?? '—'}</span>
        <span className={`trade-row-pnl ${pnlClass(pnl)}`}>{formatPnL(pnl)}</span>
        <span className="text-muted mono" style={{ fontSize: 11 }}>{trade.result}</span>
      </div>

      <div className="trade-row-detail">
        <div className="detail-grid">
          <div>
            <div className="card-title" style={{ marginBottom: 8 }}>策略信息</div>
            <div className="detail-field">
              <span className="detail-field-label">系统</span>
              <span className="detail-field-value">{trade.system}</span>
            </div>
            <div className="detail-field">
              <span className="detail-field-label">策略</span>
              <span className="detail-field-value">{trade.subsystem}</span>
            </div>
            <div className="detail-field">
              <span className="detail-field-label">品种</span>
              <span className="detail-field-value">{trade.instrument || '—'}</span>
            </div>
            <div className="detail-field">
              <span className="detail-field-label">方向</span>
              <span className="detail-field-value">{trade.direction}</span>
            </div>
            <div className="detail-field">
              <span className="detail-field-label">类型</span>
              <span className="detail-field-value">{trade.trade_type} · {trade.entry_mode}</span>
            </div>
            <div className="detail-field">
              <span className="detail-field-label">市场背景</span>
              <span className="detail-field-value">{trade.background} · {trade.trend_alignment}</span>
            </div>
          </div>

          <div>
            <div className="card-title" style={{ marginBottom: 8 }}>价格数据</div>
            <div className="detail-field">
              <span className="detail-field-label">入场</span>
              <span className="detail-field-value">{trade.entry_price}</span>
            </div>
            <div className="detail-field">
              <span className="detail-field-label">出场</span>
              <span className="detail-field-value">{trade.exit_price}</span>
            </div>
            <div className="detail-field">
              <span className="detail-field-label">止损</span>
              <span className="detail-field-value text-loss">{trade.stop_loss}</span>
            </div>
            <div className="detail-field">
              <span className="detail-field-label">止盈</span>
              <span className="detail-field-value text-win">{trade.take_profit}</span>
            </div>
            <div className="detail-field">
              <span className="detail-field-label">入场时间</span>
              <span className="detail-field-value" style={{ fontSize: 11 }}>{trade.entry_time}</span>
            </div>
            <div className="detail-field">
              <span className="detail-field-label">出场时间</span>
              <span className="detail-field-value" style={{ fontSize: 11 }}>{trade.exit_time}</span>
            </div>
            <div className="detail-field">
              <span className="detail-field-label">出场方式</span>
              <span className="detail-field-value">{trade.exit_method}</span>
            </div>
            <div className="detail-field">
              <span className="detail-field-label">盈亏</span>
              <span
                className={`detail-field-value ${pnlClass(pnl)}`}
                style={{
                  color: pnl > 0 ? 'var(--color-win)' : pnl < 0 ? 'var(--color-loss)' : 'var(--text-primary)',
                }}
              >
                {formatPnL(pnl)}
              </span>
            </div>
          </div>
        </div>

        <div className="card-title" style={{ marginTop: 16 }}>入场逻辑</div>
        <div className="position-logic" style={{ marginBottom: 16 }}>
          {trade.entry_logic || '—'}
        </div>

        {trade.scores && (
          <>
            <div className="card-title">交易评分</div>
            <ScoreDisplay scores={trade.scores} />
          </>
        )}

        {trade.logic_checks && trade.logic_checks.length > 0 && (
          <>
            <div className="card-title mt-4">逻辑自检记录</div>
            <div className="logic-timeline">
              {trade.logic_checks.map((c, i) => (
                <div key={i} className={`logic-check ${c.result === '逻辑成立' ? 'valid' : 'invalid'}`}>
                  <span className="logic-check-time">{c.time}</span>
                  <span>{c.result === '逻辑成立' ? '✓ 逻辑成立' : '✗ 逻辑失效'}</span>
                </div>
              ))}
            </div>
          </>
        )}

        {trade.screenshots && trade.screenshots.length > 0 && (
          <>
            <div className="card-title mt-4">交易截图</div>
            <div className="screenshot-grid">
              {trade.screenshots.map((id) => (
                <Screenshot key={id} id={id} onClick={(url) => window.open(url, '_blank')} />
              ))}
            </div>
          </>
        )}

        {trade.notes && (
          <>
            <div className="card-title mt-4">复盘笔记</div>
            <div className="position-logic">{trade.notes}</div>
          </>
        )}
      </div>
    </div>
  )
}
