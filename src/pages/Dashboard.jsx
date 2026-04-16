import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  loadTrades, loadSettings, saveTrade, saveScreenshot,
} from '../utils/storage'
import {
  formatPnL, pnlClass, currentLossStreak,
  todayStr, nowStr, timeAgo,
} from '../utils/helpers'
import { SCORE_DIMENSIONS } from '../constants/scoring'
import StatCard from '../components/StatCard'
import { ScoreInput } from '../components/ScoreBar'
import {
  AlertTriangle, Lock, Activity, CheckCircle, XCircle, PlusCircle, Clock,
  ClipboardPaste, Upload, X,
} from 'lucide-react'
import { useClipboardPaste } from '../hooks/useClipboardPaste'

export default function Dashboard({ onDataChange }) {
  const navigate = useNavigate()
  const [trades, setTrades] = useState([])
  const [settings, setSettings] = useState({ reminder_interval_minutes: 15 })
  const [tick, setTick] = useState(0)

  // 关单弹窗
  const [closingTrade, setClosingTrade] = useState(null)

  async function refresh() {
    const [t, s] = await Promise.all([loadTrades(), loadSettings()])
    setTrades(t)
    setSettings(s)
  }

  useEffect(() => { refresh() }, [])

  // 每 30 秒刷新一次"时间显示"，用于"多久前自检"的倒计时
  useEffect(() => {
    const id = setInterval(() => setTick((x) => x + 1), 30_000)
    return () => clearInterval(id)
  }, [])

  const today = todayStr()
  const todayTrades = trades.filter((t) => t.date === today)
  const todayClosed = todayTrades.filter((t) => t.status === '已结束')
  const todayWins = todayClosed.filter((t) => t.result === '盈利').length
  const todayLosses = todayClosed.filter((t) => t.result === '亏损').length
  const todayPnL = todayClosed.reduce((s, t) => s + (Number(t.pnl) || 0), 0)

  const openPositions = trades.filter((t) => t.status === '持仓中')
  const lossStreak = currentLossStreak(trades)
  const isLocked = lossStreak >= (settings.max_consecutive_losses || 3)
  const dailyLossExceeded =
    settings.daily_loss_limit > 0 && todayPnL <= -Math.abs(settings.daily_loss_limit)

  return (
    <div>
      <header className="page-header">
        <div className="page-header-meta">
          <div className="page-header-kicker">Dashboard · 仪表盘</div>
          <h1>今日交易</h1>
          <div className="page-header-desc">
            {today} · 今天开了 <span className="mono text-amber">{todayTrades.length}</span> 笔
            {openPositions.length > 0 && (
              <> · 持仓 <span className="mono text-amber">{openPositions.length}</span> 笔</>
            )}
          </div>
        </div>
        <div className="page-header-actions">
          <button
            className="btn btn-primary"
            onClick={() => navigate('/new-trade')}
            disabled={isLocked || dailyLossExceeded}
          >
            <PlusCircle size={14} /> 新建交易
          </button>
        </div>
      </header>

      {/* 警告横幅 */}
      {isLocked && (
        <div className="banner banner-loss">
          <Lock className="banner-icon" size={18} />
          <div className="banner-body">
            <div className="banner-title">
              连续亏损 {lossStreak} 笔 — 已锁定新建交易入口
            </div>
            <div>
              请先停下来复盘最近的交易，调整状态后再继续。可在【设置】中调整阈值。
            </div>
          </div>
        </div>
      )}

      {dailyLossExceeded && (
        <div className="banner banner-loss">
          <AlertTriangle className="banner-icon" size={18} />
          <div className="banner-body">
            <div className="banner-title">今日已达亏损限额</div>
            <div>
              今日亏损 <span className="mono">{formatPnL(todayPnL)}</span>，
              限额 <span className="mono">{formatPnL(-settings.daily_loss_limit)}</span> — 建议停止交易。
            </div>
          </div>
        </div>
      )}

      {/* 今日统计 */}
      <section className="section">
        <h2 className="section-title">今日</h2>
        <div className="stats-grid">
          <StatCard label="交易笔数" value={todayTrades.length} mono />
          <StatCard
            label="盈亏"
            value={formatPnL(todayPnL)}
            tone={todayPnL > 0 ? 'win' : todayPnL < 0 ? 'loss' : 'neutral'}
            mono
          />
          <StatCard label="胜 / 负" value={`${todayWins} / ${todayLosses}`} mono />
          <StatCard
            label="当前连亏"
            value={lossStreak}
            tone={lossStreak >= 2 ? 'loss' : ''}
            mono
            sub={`阈值 ${settings.max_consecutive_losses || 3} 笔`}
          />
        </div>
      </section>

      {/* 持仓中 */}
      {openPositions.length > 0 && (
        <section className="section">
          <h2 className="section-title">持仓监控</h2>
          {openPositions.map((t) => (
            <PositionCard
              key={t.id}
              trade={t}
              settings={settings}
              tick={tick}
              onClose={() => setClosingTrade(t)}
              onGoToCheck={() => navigate('/logic-check')}
            />
          ))}
        </section>
      )}

      {openPositions.length === 0 && (
        <section className="section">
          <h2 className="section-title">持仓监控</h2>
          <div className="empty-state">当前无持仓</div>
        </section>
      )}

      {/* 关单弹窗 */}
      {closingTrade && (
        <CloseTradeModal
          trade={closingTrade}
          onCancel={() => setClosingTrade(null)}
          onDone={async () => {
            setClosingTrade(null)
            await refresh()
            onDataChange?.()
          }}
        />
      )}
    </div>
  )
}

function PositionCard({ trade, settings, tick, onClose, onGoToCheck }) {
  const lastCheck =
    trade.logic_checks && trade.logic_checks.length > 0
      ? trade.logic_checks[trade.logic_checks.length - 1]
      : null
  const lastCheckTime = lastCheck ? lastCheck.time : trade.entry_time

  const minutesSince = lastCheckTime
    ? Math.floor(
        (Date.now() - new Date(lastCheckTime.replace(' ', 'T')).getTime()) / 60000
      )
    : 0

  const needsCheck =
    settings.enable_auto_reminder &&
    minutesSince >= (settings.reminder_interval_minutes || 15)

  return (
    <div className="position-card mb-3">
      <div className="position-header">
        <div>
          <div className="position-title">
            {trade.direction} · {trade.subsystem}
            {trade.instrument && (
              <span className="text-muted" style={{ fontSize: 13, marginLeft: 8 }}>
                {trade.instrument}
              </span>
            )}
          </div>
          <div className="position-meta">
            入场 {trade.entry_time} · {timeAgo(trade.entry_time)}
          </div>
        </div>
        <div className="row">
          <button className="btn" onClick={onGoToCheck}>
            <Activity size={14} /> 逻辑自检
          </button>
          <button className="btn btn-primary" onClick={onClose}>
            关单
          </button>
        </div>
      </div>

      {needsCheck && (
        <div className="banner banner-warning mb-3">
          <Clock className="banner-icon" size={16} />
          <div className="banner-body">
            距上次自检已过 <span className="mono">{minutesSince}</span> 分钟 — 建议立即做一次逻辑自检
          </div>
        </div>
      )}

      <div className="detail-grid" style={{ paddingTop: 0 }}>
        <div>
          <div className="detail-field">
            <span className="detail-field-label">入场价</span>
            <span className="detail-field-value">{trade.entry_price}</span>
          </div>
          <div className="detail-field">
            <span className="detail-field-label">止损</span>
            <span className="detail-field-value text-loss">{trade.stop_loss}</span>
          </div>
          <div className="detail-field">
            <span className="detail-field-label">止盈</span>
            <span className="detail-field-value text-win">{trade.take_profit}</span>
          </div>
        </div>
        <div>
          <div className="detail-field">
            <span className="detail-field-label">类型</span>
            <span className="detail-field-value">
              {trade.trade_type} · {trade.entry_mode}
            </span>
          </div>
          <div className="detail-field">
            <span className="detail-field-label">市场背景</span>
            <span className="detail-field-value">
              {trade.background} · {trade.trend_alignment}
            </span>
          </div>
          <div className="detail-field">
            <span className="detail-field-label">自检次数</span>
            <span className="detail-field-value">
              {trade.logic_checks ? trade.logic_checks.length : 0}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4">
        <div className="card-title">入场逻辑</div>
        <div className="position-logic">{trade.entry_logic || '—'}</div>
      </div>
    </div>
  )
}

// ============================================================
// 关单弹窗（含评分）
// ============================================================
function CloseTradeModal({ trade, onCancel, onDone }) {
  const [exitPrice, setExitPrice] = useState('')
  const [exitMethod, setExitMethod] = useState('止盈')
  const [pnl, setPnl] = useState('')
  const [notes, setNotes] = useState('')
  const [scores, setScores] = useState({
    system_fit: 80,
    entry_timing: 70,
    trend_alignment: 70,
    risk_reward: 70,
    execution: 80,
    patience: 70,
  })
  // 关单时新增的截图（尚未保存）
  const [newShots, setNewShots] = useState([]) // [{ blob, url, name }]

  // 剪贴板粘贴 - 模态框打开期间全程启用
  useClipboardPaste((blob) => {
    if (!blob?.type?.startsWith('image/')) return
    const url = URL.createObjectURL(blob)
    setNewShots((prev) => [
      ...prev,
      { blob, url, name: `exit_${Date.now()}.png` },
    ])
  })

  function handleFileUpload(e) {
    const files = Array.from(e.target.files || [])
    for (const f of files) {
      if (!f.type.startsWith('image/')) continue
      const url = URL.createObjectURL(f)
      setNewShots((prev) => [...prev, { blob: f, url, name: f.name }])
    }
    e.target.value = ''
  }

  function removeShot(idx) {
    setNewShots((prev) => {
      const next = [...prev]
      URL.revokeObjectURL(next[idx].url)
      next.splice(idx, 1)
      return next
    })
  }

  function calcResult() {
    const p = Number(pnl)
    if (!pnl || isNaN(p)) return '打平'
    if (p > 0) return '盈利'
    if (p < 0) return '亏损'
    return '打平'
  }

  function calcTotal() {
    let total = 0
    for (const [key, dim] of Object.entries(SCORE_DIMENSIONS)) {
      total += ((scores[key] || 0) * dim.weight) / 100
    }
    return Math.round(total)
  }

  async function handleSubmit() {
    if (!exitPrice) {
      alert('请填写出场价')
      return
    }
    if (pnl === '') {
      alert('请填写盈亏（可以是 0）')
      return
    }

    // 保存新粘贴/上传的截图
    const newIds = []
    for (const s of newShots) {
      const id = await saveScreenshot(s.blob)
      newIds.push(id)
    }

    const updated = {
      ...trade,
      exit_price: Number(exitPrice),
      exit_method: exitMethod,
      exit_time: nowStr(),
      pnl: Number(pnl),
      result: calcResult(),
      status: '已结束',
      scores,
      total_score: calcTotal(),
      notes,
      screenshots: [...(trade.screenshots || []), ...newIds],
    }
    await saveTrade(updated)
    // 清理本地 URL
    newShots.forEach((s) => URL.revokeObjectURL(s.url))
    onDone?.()
  }

  return (
    <div style={overlayStyle}>
      <div style={modalStyle}>
        <div className="row-between mb-4">
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 500 }}>
            关单 · {trade.subsystem}
          </h2>
          <button className="btn btn-ghost" onClick={onCancel}>取消</button>
        </div>

        <div className="form-grid">
          <div className="form-group">
            <label className="form-label form-label-required">出场价</label>
            <input
              type="number"
              step="0.0001"
              className="form-input mono"
              value={exitPrice}
              onChange={(e) => setExitPrice(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">出场方式</label>
            <select
              className="form-select"
              value={exitMethod}
              onChange={(e) => setExitMethod(e.target.value)}
            >
              <option>止盈</option>
              <option>止损</option>
              <option>主动平仓</option>
              <option>逻辑失效</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label form-label-required">盈亏（正为盈利，负为亏损）</label>
          <input
            type="number"
            step="0.01"
            className="form-input mono"
            value={pnl}
            onChange={(e) => setPnl(e.target.value)}
            placeholder="例如：120 或 -80"
          />
        </div>

        <div className="form-group">
          <label className="form-label">复盘笔记</label>
          <textarea
            className="form-textarea"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="这笔交易的得失、学到了什么、下次如何改进..."
          />
        </div>

        <div className="form-group">
          <label className="form-label">出场 / 复盘截图（可选）</label>
          <div className="row mb-3" style={{ flexWrap: 'wrap' }}>
            <label className="btn btn-sm">
              <Upload size={12} /> 上传
              <input
                type="file"
                accept="image/*"
                multiple
                style={{ display: 'none' }}
                onChange={handleFileUpload}
              />
            </label>
            <span
              className="text-muted mono"
              style={{ fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <ClipboardPaste size={12} /> 或 Cmd/Ctrl + V 粘贴
            </span>
            <span className="text-muted mono" style={{ fontSize: 11, marginLeft: 'auto' }}>
              新增 {newShots.length} 张
            </span>
          </div>
          {newShots.length > 0 && (
            <div className="screenshot-grid">
              {newShots.map((s, i) => (
                <div key={i} className="screenshot-item" style={{ position: 'relative' }}>
                  <img src={s.url} alt={s.name} />
                  <button
                    onClick={() => removeShot(i)}
                    style={{
                      position: 'absolute',
                      top: 4,
                      right: 4,
                      background: 'rgba(0,0,0,0.7)',
                      borderRadius: 4,
                      padding: 4,
                      color: '#fff',
                    }}
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="section">
          <h3 className="section-title">交易评分</h3>
          {Object.entries(SCORE_DIMENSIONS).map(([key, dim]) => (
            <ScoreInput
              key={key}
              label={dim.label}
              description={`(权重 ${dim.weight}%)`}
              value={scores[key]}
              onChange={(v) => setScores({ ...scores, [key]: v })}
            />
          ))}
          <div className="score-total">
            <span className="score-total-label">综合评分</span>
            <span className="score-total-value">{calcTotal()}</span>
            <span className="text-muted mono" style={{ fontSize: 11 }}>/ 100</span>
          </div>
        </div>

        <div className="row mt-4">
          <button className="btn btn-primary" onClick={handleSubmit}>
            {Number(pnl) > 0 ? <CheckCircle size={14} /> : <XCircle size={14} />}
            确认关单
          </button>
          <button className="btn btn-ghost" onClick={onCancel}>取消</button>
        </div>
      </div>
    </div>
  )
}

const overlayStyle = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(0,0,0,0.6)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 100,
  padding: 20,
  overflow: 'auto',
}

const modalStyle = {
  background: 'var(--bg-elevated)',
  border: '1px solid var(--border-default)',
  borderRadius: 12,
  padding: 28,
  maxWidth: 680,
  width: '100%',
  maxHeight: '90vh',
  overflowY: 'auto',
}
