import { useEffect, useState } from 'react'
import {
  loadTemplates, saveTemplates, resetTemplates, loadSystems,
} from '../utils/storage'
import { Plus, Trash2, Edit2, Save, X, Zap, RotateCcw } from 'lucide-react'

const EMPTY_TEMPLATE = {
  system: '',
  subsystem: '',
  instrument: '',
  direction: '',
  trade_type: 'Scalp',
  entry_mode: '顺势',
  background: '趋势',
  trend_alignment: '顺势',
}

export default function TemplateManagement() {
  const [templates, setTemplates] = useState({})
  const [systems, setSystems] = useState({})
  const [editing, setEditing] = useState(null) // null | { name, data, isNew }

  async function refresh() {
    const [t, s] = await Promise.all([loadTemplates(), loadSystems()])
    setTemplates(t)
    setSystems(s)
  }

  useEffect(() => { refresh() }, [])

  function startNew() {
    setEditing({
      name: '',
      data: { ...EMPTY_TEMPLATE },
      isNew: true,
      originalName: null,
    })
  }

  function startEdit(name) {
    setEditing({
      name,
      data: { ...templates[name] },
      isNew: false,
      originalName: name,
    })
  }

  function cancel() {
    setEditing(null)
  }

  async function saveTemplate() {
    if (!editing.name.trim()) {
      alert('请填写模板名称')
      return
    }
    if (!editing.data.system || !editing.data.subsystem) {
      alert('请选择系统和子策略')
      return
    }
    const newTemplates = { ...templates }
    // 如果是改名，删掉原名
    if (editing.originalName && editing.originalName !== editing.name) {
      delete newTemplates[editing.originalName]
    }
    newTemplates[editing.name] = editing.data
    await saveTemplates(newTemplates)
    setEditing(null)
    await refresh()
  }

  async function deleteTemplate(name) {
    if (!confirm(`确认删除模板【${name}】？`)) return
    const newTemplates = { ...templates }
    delete newTemplates[name]
    await saveTemplates(newTemplates)
    await refresh()
  }

  async function handleReset() {
    if (!confirm('确认将交易模板重置为默认？会覆盖所有自定义模板。')) return
    await resetTemplates()
    await refresh()
  }

  const subsystems = editing?.data?.system && systems[editing.data.system]
    ? Object.keys(systems[editing.data.system].subsystems)
    : []

  return (
    <div>
      <header className="page-header">
        <div className="page-header-meta">
          <div className="page-header-kicker">Templates · 交易模板</div>
          <h1>快速录入模板</h1>
          <div className="page-header-desc">
            预先配置常用的系统/子策略/品种/类型，新建交易时一键套用 — 日内交易者的加速器
          </div>
        </div>
        <div className="page-header-actions">
          <button className="btn" onClick={handleReset}>
            <RotateCcw size={14} /> 重置为默认
          </button>
          <button className="btn btn-primary" onClick={startNew}>
            <Plus size={14} /> 新建模板
          </button>
        </div>
      </header>

      {editing && <TemplateEditor
        editing={editing}
        setEditing={setEditing}
        systems={systems}
        subsystems={subsystems}
        onSave={saveTemplate}
        onCancel={cancel}
      />}

      <section className="section">
        <h2 className="section-title">当前模板</h2>
        {Object.keys(templates).length === 0 ? (
          <div className="empty-state">暂无模板，点右上角「新建模板」开始</div>
        ) : (
          <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
            {Object.entries(templates).map(([name, data]) => (
              <TemplateCard
                key={name}
                name={name}
                data={data}
                onEdit={() => startEdit(name)}
                onDelete={() => deleteTemplate(name)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

function TemplateCard({ name, data, onEdit, onDelete }) {
  return (
    <div className="card" style={{ position: 'relative' }}>
      <div className="row-between mb-3">
        <div
          style={{
            fontWeight: 500,
            fontSize: 14,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            color: 'var(--text-primary)',
          }}
        >
          <Zap size={14} className="text-amber" />
          {name}
        </div>
        <div className="row">
          <button className="btn btn-ghost btn-sm" onClick={onEdit}>
            <Edit2 size={12} />
          </button>
          <button className="btn btn-ghost btn-sm" onClick={onDelete}>
            <Trash2 size={12} />
          </button>
        </div>
      </div>

      <div className="detail-field">
        <span className="detail-field-label">系统</span>
        <span className="detail-field-value" style={{ fontSize: 11 }}>{data.system}</span>
      </div>
      <div className="detail-field">
        <span className="detail-field-label">子策略</span>
        <span className="detail-field-value" style={{ fontSize: 11 }}>{data.subsystem}</span>
      </div>
      <div className="detail-field">
        <span className="detail-field-label">品种</span>
        <span className="detail-field-value">{data.instrument || '—'}</span>
      </div>
      <div className="detail-field">
        <span className="detail-field-label">方向</span>
        <span className="detail-field-value">
          {data.direction || <span className="text-muted">下单时选</span>}
        </span>
      </div>
      <div className="detail-field">
        <span className="detail-field-label">类型</span>
        <span className="detail-field-value">{data.trade_type} · {data.entry_mode}</span>
      </div>
      <div className="detail-field">
        <span className="detail-field-label">背景</span>
        <span className="detail-field-value">
          {data.background} · {data.trend_alignment}
        </span>
      </div>
    </div>
  )
}

function TemplateEditor({ editing, setEditing, systems, subsystems, onSave, onCancel }) {
  const setField = (k, v) => setEditing((e) => ({ ...e, data: { ...e.data, [k]: v } }))
  const setName = (v) => setEditing((e) => ({ ...e, name: v }))

  return (
    <section className="section">
      <div className="card" style={{ borderColor: 'var(--accent-amber)' }}>
        <div className="row-between mb-4">
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Zap size={14} className="text-amber" />
            {editing.isNew ? '新建模板' : '编辑模板'}
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onCancel}>
            <X size={12} />
          </button>
        </div>

        <div className="form-group">
          <label className="form-label form-label-required">模板名称</label>
          <input
            type="text"
            className="form-input"
            value={editing.name}
            onChange={(e) => setName(e.target.value)}
            placeholder="例如：⚡ NQ 开盘突破"
          />
        </div>

        <div className="form-grid">
          <div className="form-group">
            <label className="form-label form-label-required">系统</label>
            <select
              className="form-select"
              value={editing.data.system}
              onChange={(e) => {
                const sys = e.target.value
                const firstSub = sys && systems[sys]
                  ? Object.keys(systems[sys].subsystems)[0]
                  : ''
                setEditing((ed) => ({
                  ...ed,
                  data: { ...ed.data, system: sys, subsystem: firstSub },
                }))
              }}
            >
              <option value="">选择系统</option>
              {Object.keys(systems).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label form-label-required">子策略</label>
            <select
              className="form-select"
              value={editing.data.subsystem}
              onChange={(e) => setField('subsystem', e.target.value)}
              disabled={!editing.data.system}
            >
              {subsystems.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">品种（可在下单时修改）</label>
            <input
              type="text"
              className="form-input"
              list="tpl-instruments"
              value={editing.data.instrument}
              onChange={(e) => setField('instrument', e.target.value)}
              placeholder="例如 ES / MES / NQ / MNQ"
            />
            <datalist id="tpl-instruments">
              {COMMON_INSTRUMENTS.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>
          <div className="form-group">
            <label className="form-label">默认方向</label>
            <select
              className="form-select"
              value={editing.data.direction}
              onChange={(e) => setField('direction', e.target.value)}
            >
              <option value="">下单时再选 ↙</option>
              <option value="多">固定为 多</option>
              <option value="空">固定为 空</option>
            </select>
          </div>
        </div>

        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">类型</label>
            <select
              className="form-select"
              value={editing.data.trade_type}
              onChange={(e) => setField('trade_type', e.target.value)}
            >
              <option>Scalp</option>
              <option>Swing</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">入场方式</label>
            <select
              className="form-select"
              value={editing.data.entry_mode}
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
              value={editing.data.background}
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
              value={editing.data.trend_alignment}
              onChange={(e) => setField('trend_alignment', e.target.value)}
            >
              <option>顺势</option>
              <option>逆势</option>
            </select>
          </div>
        </div>

        <div className="row mt-4">
          <button className="btn btn-primary" onClick={onSave}>
            <Save size={14} /> 保存模板
          </button>
          <button className="btn btn-ghost" onClick={onCancel}>取消</button>
        </div>
      </div>
    </section>
  )
}
