import { useEffect, useState } from 'react'
import { loadSystems, saveSystems } from '../utils/storage'
import { Plus, Trash2, ChevronDown, ChevronRight } from 'lucide-react'

export default function SystemManagement() {
  const [systems, setSystems] = useState({})
  const [expanded, setExpanded] = useState({})
  const [newSysName, setNewSysName] = useState('')
  const [newSysSub, setNewSysSub] = useState('')
  const [newSysDesc, setNewSysDesc] = useState('')
  const [addToSystem, setAddToSystem] = useState('')
  const [newSubName, setNewSubName] = useState('')
  const [newSubDesc, setNewSubDesc] = useState('')

  async function refresh() {
    const s = await loadSystems()
    setSystems(s)
    if (!addToSystem && Object.keys(s).length > 0) {
      setAddToSystem(Object.keys(s)[0])
    }
  }

  useEffect(() => { refresh() }, [])

  async function handleAddSystem(e) {
    e.preventDefault()
    if (!newSysName.trim() || !newSysSub.trim()) {
      alert('请填写系统名称和第一个子策略名称')
      return
    }
    const updated = {
      ...systems,
      [newSysName]: {
        subsystems: {
          [newSysSub]: { description: newSysDesc },
        },
      },
    }
    await saveSystems(updated)
    setNewSysName(''); setNewSysSub(''); setNewSysDesc('')
    await refresh()
  }

  async function handleAddSubsystem(e) {
    e.preventDefault()
    if (!newSubName.trim() || !addToSystem) {
      alert('请填写子策略名称')
      return
    }
    const updated = {
      ...systems,
      [addToSystem]: {
        ...systems[addToSystem],
        subsystems: {
          ...systems[addToSystem].subsystems,
          [newSubName]: { description: newSubDesc },
        },
      },
    }
    await saveSystems(updated)
    setNewSubName(''); setNewSubDesc('')
    await refresh()
  }

  async function handleDeleteSub(sysName, subName) {
    if (!confirm(`确认删除【${subName}】？此操作不可撤销。`)) return
    const updated = { ...systems }
    const newSubs = { ...updated[sysName].subsystems }
    delete newSubs[subName]
    if (Object.keys(newSubs).length === 0) {
      delete updated[sysName]
    } else {
      updated[sysName] = { ...updated[sysName], subsystems: newSubs }
    }
    await saveSystems(updated)
    await refresh()
  }

  return (
    <div>
      <header className="page-header">
        <div className="page-header-meta">
          <div className="page-header-kicker">Systems · 系统管理</div>
          <h1>交易系统</h1>
          <div className="page-header-desc">
            维护你的交易系统库 — 只有在系统内的交易才值得执行
          </div>
        </div>
      </header>

      <section className="section">
        <h2 className="section-title">当前系统</h2>
        {Object.entries(systems).map(([sysName, sysData]) => (
          <div key={sysName} className="trade-row" style={{ marginBottom: 8 }}>
            <div
              className="trade-row-summary"
              style={{ gridTemplateColumns: 'auto 1fr auto' }}
              onClick={() => setExpanded({ ...expanded, [sysName]: !expanded[sysName] })}
            >
              <span className="text-muted">
                {expanded[sysName] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </span>
              <span className="trade-row-name">{sysName}</span>
              <span className="text-muted mono" style={{ fontSize: 11 }}>
                {Object.keys(sysData.subsystems).length} 个子策略
              </span>
            </div>
            {expanded[sysName] && (
              <div className="trade-row-detail" style={{ display: 'block' }}>
                {Object.entries(sysData.subsystems).map(([subName, subData]) => (
                  <div
                    key={subName}
                    className="row-between"
                    style={{ padding: '8px 0', borderBottom: '1px dashed var(--border-subtle)' }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{subName}</div>
                      <div className="text-muted" style={{ fontSize: 11, marginTop: 2 }}>
                        {subData.description || '（无描述）'}
                      </div>
                    </div>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleDeleteSub(sysName, subName)}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </section>

      <section className="section">
        <h2 className="section-title">添加新的交易系统</h2>
        <div className="card">
          <form onSubmit={handleAddSystem}>
            <div className="form-group">
              <label className="form-label form-label-required">系统名称</label>
              <input
                type="text"
                className="form-input"
                value={newSysName}
                onChange={(e) => setNewSysName(e.target.value)}
                placeholder="例如：5. 反转交易系统"
              />
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label form-label-required">第一个子策略</label>
                <input
                  type="text"
                  className="form-input"
                  value={newSysSub}
                  onChange={(e) => setNewSysSub(e.target.value)}
                  placeholder="例如：5.1 双顶/双底反转"
                />
              </div>
              <div className="form-group">
                <label className="form-label">子策略描述</label>
                <input
                  type="text"
                  className="form-input"
                  value={newSysDesc}
                  onChange={(e) => setNewSysDesc(e.target.value)}
                  placeholder="例如：在关键位形成双顶或双底后反向入场"
                />
              </div>
            </div>
            <button type="submit" className="btn btn-primary">
              <Plus size={14} /> 添加系统
            </button>
          </form>
        </div>
      </section>

      <section className="section">
        <h2 className="section-title">添加子策略</h2>
        <div className="card">
          <form onSubmit={handleAddSubsystem}>
            <div className="form-group">
              <label className="form-label">添加到哪个系统</label>
              <select
                className="form-select"
                value={addToSystem}
                onChange={(e) => setAddToSystem(e.target.value)}
              >
                {Object.keys(systems).map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label form-label-required">子策略名称</label>
                <input
                  type="text"
                  className="form-input"
                  value={newSubName}
                  onChange={(e) => setNewSubName(e.target.value)}
                  placeholder="例如：3.2 反转 Always In"
                />
              </div>
              <div className="form-group">
                <label className="form-label">描述</label>
                <input
                  type="text"
                  className="form-input"
                  value={newSubDesc}
                  onChange={(e) => setNewSubDesc(e.target.value)}
                  placeholder="例如：Always In 方向反转信号"
                />
              </div>
            </div>
            <button type="submit" className="btn btn-primary">
              <Plus size={14} /> 添加子策略
            </button>
          </form>
        </div>
      </section>
    </div>
  )
}
