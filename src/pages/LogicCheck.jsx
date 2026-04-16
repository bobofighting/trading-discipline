import { useEffect, useState } from 'react'
import { loadTrades, saveTrade, saveScreenshot } from '../utils/storage'
import { nowStr, timeAgo } from '../utils/helpers'
import { CheckCircle2, XCircle, Clock, ClipboardPaste, Upload, Image as ImageIcon } from 'lucide-react'
import { useClipboardPaste } from '../hooks/useClipboardPaste'
import Screenshot from '../components/Screenshot'

export default function LogicCheck({ onDataChange }) {
  const [trades, setTrades] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [flash, setFlash] = useState(null) // 粘贴成功的提示

  async function refresh() {
    const t = await loadTrades()
    setTrades(t)
    const open = t.filter((x) => x.status === '持仓中')
    if (open.length > 0 && !selectedId) {
      setSelectedId(open[0].id)
    }
  }

  useEffect(() => { refresh() }, [])

  const open = trades.filter((t) => t.status === '持仓中')
  const current = open.find((t) => t.id === selectedId)

  // 粘贴/上传截图 -> 直接保存到当前持仓交易
  async function addScreenshot(blob) {
    if (!current || !blob?.type?.startsWith('image/')) return
    const id = await saveScreenshot(blob)
    const updated = {
      ...current,
      screenshots: [...(current.screenshots || []), id],
    }
    await saveTrade(updated)
    await refresh()
    onDataChange?.()
    setFlash(`已保存截图 · ${nowStr().slice(11)}`)
    setTimeout(() => setFlash(null), 2500)
  }

  useClipboardPaste((blob) => addScreenshot(blob), !!current)

  function handleFileUpload(e) {
    const files = Array.from(e.target.files || [])
    for (const f of files) {
      if (f.type.startsWith('image/')) addScreenshot(f)
    }
    e.target.value = ''
  }

  async function submitCheck(result) {
    if (!current) return
    const checks = current.logic_checks || []
    const updated = {
      ...current,
      logic_checks: [
        ...checks,
        { time: nowStr(), result },
      ],
    }
    await saveTrade(updated)
    await refresh()
    onDataChange?.()
  }

  if (open.length === 0) {
    return (
      <div>
        <header className="page-header">
          <div className="page-header-meta">
            <div className="page-header-kicker">Logic Check · 逻辑自检</div>
            <h1>持仓逻辑检查</h1>
          </div>
        </header>
        <div className="empty-state">当前没有持仓中的交易</div>
      </div>
    )
  }

  return (
    <div>
      <header className="page-header">
        <div className="page-header-meta">
          <div className="page-header-kicker">Logic Check · 逻辑自检</div>
          <h1>持仓逻辑检查</h1>
          <div className="page-header-desc">
            定时重读入场逻辑，确认仍然成立 — 一旦失效，立即离场
          </div>
        </div>
      </header>

      {open.length > 1 && (
        <section className="section">
          <h2 className="section-title">选择持仓</h2>
          <div className="chip-group">
            {open.map((t) => (
              <button
                key={t.id}
                className={`chip ${t.id === selectedId ? 'active' : ''}`}
                onClick={() => setSelectedId(t.id)}
              >
                {t.direction} · {t.subsystem}
                {t.instrument && ` · ${t.instrument}`}
              </button>
            ))}
          </div>
        </section>
      )}

      {current && (
        <>
          <section className="section">
            <h2 className="section-title">入场逻辑</h2>
            <div className="position-card">
              <div className="position-header">
                <div>
                  <div className="position-title">
                    {current.direction} · {current.subsystem}
                    {current.instrument && (
                      <span className="text-muted" style={{ fontSize: 13, marginLeft: 8 }}>
                        {current.instrument}
                      </span>
                    )}
                  </div>
                  <div className="position-meta">
                    入场 {current.entry_time} · {timeAgo(current.entry_time)}
                  </div>
                </div>
              </div>

              <div className="position-logic" style={{ fontSize: 15, lineHeight: 1.7 }}>
                {current.entry_logic || '（未填写入场逻辑）'}
              </div>

              <div className="detail-grid mt-4">
                <div>
                  <div className="detail-field">
                    <span className="detail-field-label">入场价</span>
                    <span className="detail-field-value">{current.entry_price}</span>
                  </div>
                  <div className="detail-field">
                    <span className="detail-field-label">止损</span>
                    <span className="detail-field-value text-loss">{current.stop_loss}</span>
                  </div>
                  <div className="detail-field">
                    <span className="detail-field-label">止盈</span>
                    <span className="detail-field-value text-win">{current.take_profit}</span>
                  </div>
                </div>
                <div>
                  <div className="detail-field">
                    <span className="detail-field-label">方向</span>
                    <span className="detail-field-value">{current.direction}</span>
                  </div>
                  <div className="detail-field">
                    <span className="detail-field-label">类型</span>
                    <span className="detail-field-value">
                      {current.trade_type} · {current.entry_mode}
                    </span>
                  </div>
                  <div className="detail-field">
                    <span className="detail-field-label">自检次数</span>
                    <span className="detail-field-value">
                      {(current.logic_checks || []).length}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="section">
            <h2 className="section-title">做出判断</h2>
            <div className="card">
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>
                重读上方入场逻辑，对照当前行情 — 这段逻辑是否仍然成立？
              </div>
              <div className="row">
                <button
                  className="btn btn-win"
                  style={{ fontSize: 14, padding: '12px 24px' }}
                  onClick={() => submitCheck('逻辑成立')}
                >
                  <CheckCircle2 size={16} /> 逻辑成立 — 继续持有
                </button>
                <button
                  className="btn btn-loss"
                  style={{ fontSize: 14, padding: '12px 24px' }}
                  onClick={() => {
                    if (confirm('逻辑已失效 — 建议立即平仓。要标记这一次自检为"逻辑失效"吗？')) {
                      submitCheck('逻辑失效')
                    }
                  }}
                >
                  <XCircle size={16} /> 逻辑失效 — 立即离场
                </button>
              </div>
            </div>
          </section>

          <section className="section">
            <h2 className="section-title">盘中截图</h2>
            <div className="card">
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
                  <ClipboardPaste size={12} /> 或 Cmd/Ctrl + V 直接粘贴当前行情截图
                </span>
                <span className="text-muted mono" style={{ fontSize: 11, marginLeft: 'auto' }}>
                  已存 {(current.screenshots || []).length} 张
                </span>
              </div>

              {flash && (
                <div className="banner banner-success mb-3" style={{ padding: '8px 12px' }}>
                  <ImageIcon className="banner-icon" size={14} />
                  <div className="banner-body" style={{ fontSize: 12 }}>{flash}</div>
                </div>
              )}

              {(current.screenshots || []).length === 0 ? (
                <div className="text-muted mono" style={{ fontSize: 11, padding: '8px 0' }}>
                  还没有截图。粘贴或上传会立刻保存到这笔交易。
                </div>
              ) : (
                <div className="screenshot-grid">
                  {current.screenshots.map((id) => (
                    <Screenshot key={id} id={id} onClick={(url) => window.open(url, '_blank')} />
                  ))}
                </div>
              )}
            </div>
          </section>

          {(current.logic_checks || []).length > 0 && (
            <section className="section">
              <h2 className="section-title">自检历史</h2>
              <div className="card">
                <div className="logic-timeline">
                  {[...current.logic_checks].reverse().map((c, i) => (
                    <div
                      key={i}
                      className={`logic-check ${c.result === '逻辑成立' ? 'valid' : 'invalid'}`}
                    >
                      <Clock size={12} style={{ opacity: 0.6 }} />
                      <span className="logic-check-time">{c.time}</span>
                      <span>
                        {c.result === '逻辑成立'
                          ? '✓ 逻辑成立'
                          : '✗ 逻辑失效'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}
