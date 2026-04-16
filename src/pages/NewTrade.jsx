import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  loadSystems, loadTemplates, saveTrade, saveScreenshot,
} from '../utils/storage'
import {
  genId, nowStr, todayStr, calcRiskReward,
} from '../utils/helpers'
import { ENTRY_CHECKLIST } from '../constants/scoring'
import { COMMON_INSTRUMENTS } from '../constants/systems'
import {
  CheckCircle2, Upload, X, ChevronRight, ClipboardPaste, Zap, Settings2,
} from 'lucide-react'
import { useClipboardPaste } from '../hooks/useClipboardPaste'

export default function NewTrade({ onDataChange }) {
  const navigate = useNavigate()
  const [systems, setSystems] = useState({})
  const [templates, setTemplates] = useState({})

  // 快速模式开关 & 当前模板
  const [quickMode, setQuickMode] = useState(() => {
    return localStorage.getItem('quickMode') === '1'
  })
  const [selectedTemplate, setSelectedTemplate] = useState('')

  // 入场检查
  const [checks, setChecks] = useState(ENTRY_CHECKLIST.map(() => false))
  const [quickConfirm, setQuickConfirm] = useState(false) // 快速模式的单一确认

  const [form, setForm] = useState({
    system: '',
    subsystem: '',
    instrument: '',
    direction: '多',
    trade_type: 'Swing',
    entry_mode: '顺势',
    background: '趋势',
    trend_alignment: '顺势',
    entry_price: '',
    stop_loss: '',
    take_profit: '',
    entry_logic: '',
  })

  const [screenshots, setScreenshots] = useState([]) // [{ id, blob, url }]

  // 保存快速模式开关的偏好
  useEffect(() => {
    localStorage.setItem('quickMode', quickMode ? '1' : '0')
  }, [quickMode])

  // 从剪贴板粘贴图片 - 复用上传逻辑
  const addScreenshotFromBlob = (blob, name = `pasted_${Date.now()}.png`) => {
    if (!blob || !blob.type?.startsWith('image/')) return
    const localUrl = URL.createObjectURL(blob)
    setScreenshots((prev) => [...prev, { blob, url: localUrl, name }])
  }

  useClipboardPaste((blob) => addScreenshotFromBlob(blob))

  useEffect(() => {
    Promise.all([loadSystems(), loadTemplates()]).then(([s, t]) => {
      setSystems(s)
      setTemplates(t)
      const firstSys = Object.keys(s)[0]
      if (firstSys) {
        const firstSub = Object.keys(s[firstSys].subsystems)[0]
        setForm((f) => ({ ...f, system: firstSys, subsystem: firstSub }))
      }
    })
  }, [])

  const allChecked = quickMode ? quickConfirm : checks.every((v) => v)
  const subsystems = form.system && systems[form.system]
    ? Object.keys(systems[form.system].subsystems)
    : []

  const rr = calcRiskReward(
    form.entry_price, form.stop_loss, form.take_profit, form.direction
  )

  function setField(k, v) {
    setForm((f) => ({ ...f, [k]: v }))
  }

  // 应用模板 - 覆盖除价格/逻辑外的字段
  function applyTemplate(name) {
    setSelectedTemplate(name)
    if (!name || !templates[name]) return
    const tpl = templates[name]
    setForm((f) => ({
      ...f,
      system: tpl.system || f.system,
      subsystem: tpl.subsystem || f.subsystem,
      instrument: tpl.instrument || '',
      direction: tpl.direction || f.direction, // 若模板无方向，保留当前
      trade_type: tpl.trade_type || f.trade_type,
      entry_mode: tpl.entry_mode || f.entry_mode,
      background: tpl.background || f.background,
      trend_alignment: tpl.trend_alignment || f.trend_alignment,
    }))
  }

  async function handleScreenshotUpload(e) {
    const files = Array.from(e.target.files || [])
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue
      const blob = file
      const localUrl = URL.createObjectURL(blob)
      setScreenshots((prev) => [
        ...prev,
        { blob, url: localUrl, name: file.name },
      ])
    }
    e.target.value = ''
  }

  function removeScreenshot(idx) {
    setScreenshots((prev) => {
      const next = [...prev]
      URL.revokeObjectURL(next[idx].url)
      next.splice(idx, 1)
      return next
    })
  }

  async function handleSubmit() {
    if (!allChecked) {
      alert(quickMode ? '请先确认入场检查' : '请先完成所有入场检查项')
      return
    }
    if (!form.entry_price || !form.stop_loss || !form.take_profit) {
      alert('请填写入场价、止损、止盈')
      return
    }
    // 快速模式允许入场逻辑为空（收盘再补）
    if (!quickMode && !form.entry_logic.trim()) {
      alert('请写清楚入场逻辑（持仓中会依据这段逻辑做自检）')
      return
    }
    if (!form.subsystem) {
      alert('请选择子策略')
      return
    }

    // 保存截图
    const ssIds = []
    for (const s of screenshots) {
      const id = await saveScreenshot(s.blob)
      ssIds.push(id)
    }

    const trade = {
      id: genId(),
      date: todayStr(),
      ...form,
      entry_price: Number(form.entry_price),
      stop_loss: Number(form.stop_loss),
      take_profit: Number(form.take_profit),
      entry_time: nowStr(),
      status: '持仓中',
      screenshots: ssIds,
      logic_checks: [],
    }

    await saveTrade(trade)
    // 清理本地 URL
    screenshots.forEach((s) => URL.revokeObjectURL(s.url))
    onDataChange?.()
    navigate('/')
  }

  return (
    <div>
      <header className="page-header">
        <div className="page-header-meta">
          <div className="page-header-kicker">New Trade · 新建交易</div>
          <h1>开仓</h1>
          <div className="page-header-desc">
            {quickMode
              ? '⚡ 极速模式 — 只需价格 + 截图，其他字段由模板填充'
              : '完成入场检查清单后，方可进入下一步'}
          </div>
        </div>
        <div className="page-header-actions">
          <label
            className="chip"
            style={{
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              ...(quickMode
                ? { background: 'var(--accent-amber-bg)', borderColor: 'var(--accent-amber)', color: 'var(--accent-amber)' }
                : {}),
            }}
          >
            <input
              type="checkbox"
              checked={quickMode}
              onChange={(e) => setQuickMode(e.target.checked)}
              style={{ display: 'none' }}
            />
            <Zap size={12} /> 极速模式
          </label>
        </div>
      </header>

      {/* 快速模式：模板选择区 */}
      {quickMode && (
        <section className="section">
          <div className="card" style={{ borderColor: 'var(--accent-amber)' }}>
            <div className="row-between mb-3">
              <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Zap size={14} className="text-amber" /> 选择模板
              </div>
              <Link to="/templates" className="btn btn-ghost btn-sm">
                <Settings2 size={12} /> 管理模板
              </Link>
            </div>

            {Object.keys(templates).length === 0 ? (
              <div className="text-muted" style={{ fontSize: 12, padding: '8px 0' }}>
                还没有模板，先去<Link to="/templates" className="text-amber"> 模板管理</Link> 建一个
              </div>
            ) : (
              <div className="chip-group">
                {Object.keys(templates).map((name) => (
                  <button
                    key={name}
                    className={`chip ${selectedTemplate === name ? 'active' : ''}`}
                    onClick={() => applyTemplate(name)}
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}

            {selectedTemplate && templates[selectedTemplate] && (
              <div
                className="mt-3"
                style={{
                  padding: 12,
                  background: 'var(--bg-surface)',
                  borderRadius: 8,
                  fontSize: 11,
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.7,
                }}
              >
                将套用 → {templates[selectedTemplate].subsystem} · {templates[selectedTemplate].instrument || '品种待定'} ·{' '}
                {templates[selectedTemplate].trade_type} · {templates[selectedTemplate].entry_mode} · {templates[selectedTemplate].background}/{templates[selectedTemplate].trend_alignment}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 入场检查：完整清单 vs 极速确认 */}
      {quickMode ? (
        <section className="section">
          <div className="card">
            <label className="checklist-item" style={{ cursor: 'pointer', borderBottom: 'none', padding: 0 }}>
              <input
                type="checkbox"
                checked={quickConfirm}
                onChange={(e) => setQuickConfirm(e.target.checked)}
                style={{ width: 18, height: 18, accentColor: 'var(--accent-amber)', flexShrink: 0 }}
              />
              <span className="checklist-text">
                我已心里过一遍入场检查：在系统内 · 趋势明确 · 信号完整 · 止损合理 · 盈亏比达标 · 专注状态
              </span>
              {quickConfirm && <CheckCircle2 size={14} className="text-win" />}
            </label>
          </div>
        </section>
      ) : (
        <section className="section">
          <h2 className="section-title">入场检查</h2>
          <div className="card">
            {ENTRY_CHECKLIST.map((text, i) => (
              <label key={i} className="checklist-item" style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={checks[i]}
                  onChange={(e) => {
                    const next = [...checks]
                    next[i] = e.target.checked
                    setChecks(next)
                  }}
                  style={{
                    width: 18, height: 18,
                    accentColor: 'var(--accent-amber)',
                    flexShrink: 0,
                  }}
                />
                <span className="checklist-text">{text}</span>
                {checks[i] && <CheckCircle2 size={14} className="text-win" />}
              </label>
            ))}
            {!allChecked && (
              <div className="text-muted mono mt-3" style={{ fontSize: 11 }}>
                ⚠ 必须勾选所有项才能提交
              </div>
            )}
          </div>
        </section>
      )}

      {/* 交易信息 - 快速模式下只显示方向（如果模板没固定） */}
      {quickMode ? (
        <section className="section">
          <h2 className="section-title">方向</h2>
          <div className="card">
            <div className="row" style={{ gap: 12 }}>
              <button
                className={`btn ${form.direction === '多' ? 'btn-win' : ''}`}
                style={{ flex: 1, padding: '16px', fontSize: 15 }}
                onClick={() => setField('direction', '多')}
              >
                📈 多 (Long)
              </button>
              <button
                className={`btn ${form.direction === '空' ? 'btn-loss' : ''}`}
                style={{ flex: 1, padding: '16px', fontSize: 15 }}
                onClick={() => setField('direction', '空')}
              >
                📉 空 (Short)
              </button>
            </div>
            {!quickMode || !form.instrument ? null : (
              <div className="text-muted mono mt-3" style={{ fontSize: 11 }}>
                品种: {form.instrument} · 模板: {selectedTemplate || '—'}
              </div>
            )}
          </div>
        </section>
      ) : (
      <section className="section">
        <h2 className="section-title">交易信息</h2>
        <div className="card">
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label form-label-required">系统</label>
              <select
                className="form-select"
                value={form.system}
                onChange={(e) => {
                  const sys = e.target.value
                  const firstSub = sys && systems[sys]
                    ? Object.keys(systems[sys].subsystems)[0]
                    : ''
                  setForm((f) => ({ ...f, system: sys, subsystem: firstSub }))
                }}
              >
                {Object.keys(systems).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label form-label-required">子策略</label>
              <select
                className="form-select"
                value={form.subsystem}
                onChange={(e) => setField('subsystem', e.target.value)}
              >
                {subsystems.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">品种</label>
              <input
                type="text"
                className="form-input"
                list="common-instruments"
                value={form.instrument}
                onChange={(e) => setField('instrument', e.target.value)}
                placeholder="例如 ES / MES / NQ / MNQ"
              />
              <datalist id="common-instruments">
                {COMMON_INSTRUMENTS.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>
            <div className="form-group">
              <label className="form-label">方向</label>
              <select
                className="form-select"
                value={form.direction}
                onChange={(e) => setField('direction', e.target.value)}
              >
                <option>多</option>
                <option>空</option>
              </select>
            </div>
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">类型</label>
              <select
                className="form-select"
                value={form.trade_type}
                onChange={(e) => setField('trade_type', e.target.value)}
              >
                <option>Swing</option>
                <option>Scalp</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">入场方式</label>
              <select
                className="form-select"
                value={form.entry_mode}
                onChange={(e) => setField('entry_mode', e.target.value)}
              >
                <option>顺势</option>
                <option>逆势</option>
                <option>反转</option>
                <option>突破</option>
              </select>
            </div>
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">市场背景</label>
              <select
                className="form-select"
                value={form.background}
                onChange={(e) => setField('background', e.target.value)}
              >
                <option>趋势</option>
                <option>区间</option>
                <option>过渡</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">趋势对齐</label>
              <select
                className="form-select"
                value={form.trend_alignment}
                onChange={(e) => setField('trend_alignment', e.target.value)}
              >
                <option>顺势</option>
                <option>逆势</option>
              </select>
            </div>
          </div>
        </div>
      </section>
      )}

      {/* 价格 */}
      <section className="section">
        <h2 className="section-title">价格</h2>
        <div className="card">
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label form-label-required">入场价</label>
              <input
                type="number"
                step="0.0001"
                className="form-input mono"
                value={form.entry_price}
                onChange={(e) => setField('entry_price', e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label form-label-required">止损</label>
              <input
                type="number"
                step="0.0001"
                className="form-input mono"
                value={form.stop_loss}
                onChange={(e) => setField('stop_loss', e.target.value)}
              />
            </div>
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label form-label-required">止盈</label>
              <input
                type="number"
                step="0.0001"
                className="form-input mono"
                value={form.take_profit}
                onChange={(e) => setField('take_profit', e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">盈亏比</label>
              <div
                className="form-input mono"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  background: 'var(--bg-base)',
                  color: rr && Number(rr) >= 1.5 ? 'var(--color-win)' : 'var(--color-loss)',
                }}
              >
                {rr ? `${rr} : 1` : '—'}
              </div>
              <div className="form-help">建议 ≥ 1.5</div>
            </div>
          </div>
        </div>
      </section>

      {/* 入场逻辑 */}
      <section className="section">
        <h2 className="section-title">入场逻辑</h2>
        <div className="card">
          <div className="form-group">
            <label className="form-label form-label-required">
              用自己的话写清楚为什么要做这笔交易
            </label>
            <textarea
              className="form-textarea"
              rows={5}
              value={form.entry_logic}
              onChange={(e) => setField('entry_logic', e.target.value)}
              placeholder="举例：NQ 已在 20400 附近形成双底，4H 级别趋势向上，当前回调到 21DMA 支撑。预期反弹至前高 20800。一旦跌破 20350 双底低点，逻辑失效。"
            />
            <div className="form-help">
              这段逻辑将在持仓期间不断提醒你 — 清晰、具体，包含失效条件
            </div>
          </div>
        </div>
      </section>

      {/* 截图 */}
      <section className="section">
        <h2 className="section-title">入场截图（可选）</h2>
        <div className="card">
          <div className="row mb-3" style={{ flexWrap: 'wrap' }}>
            <label className="btn">
              <Upload size={14} /> 上传截图
              <input
                type="file"
                accept="image/*"
                multiple
                style={{ display: 'none' }}
                onChange={handleScreenshotUpload}
              />
            </label>
            <span
              className="text-muted mono"
              style={{ fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <ClipboardPaste size={12} /> 也可直接 Cmd/Ctrl + V 粘贴截图
            </span>
            <span className="text-muted mono" style={{ fontSize: 11, marginLeft: 'auto' }}>
              已选 {screenshots.length} 张
            </span>
          </div>
          {screenshots.length > 0 && (
            <div className="screenshot-grid">
              {screenshots.map((s, i) => (
                <div key={i} className="screenshot-item" style={{ position: 'relative' }}>
                  <img src={s.url} alt={s.name} />
                  <button
                    onClick={() => removeScreenshot(i)}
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
      </section>

      {/* 提交 */}
      <div className="row" style={{ justifyContent: 'flex-end', marginTop: 24 }}>
        <button className="btn btn-ghost" onClick={() => navigate('/')}>取消</button>
        <button
          className="btn btn-primary"
          disabled={!allChecked}
          onClick={handleSubmit}
        >
          确认开仓 <ChevronRight size={14} />
        </button>
      </div>
    </div>
  )
}
