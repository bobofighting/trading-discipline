import { useEffect, useState } from 'react'
import {
  loadSettings, saveSettings, clearAllTrades, resetSystems,
  downloadJSON,
} from '../utils/storage'
import { exportToExcel } from '../utils/excelExport'
import { DEFAULT_SETTINGS } from '../constants/systems'
import {
  AlertTriangle, Save, Download, Trash2, RotateCcw, FileSpreadsheet, Loader2,
} from 'lucide-react'

export default function Settings({ onDataChange }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [saved, setSaved] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const [excelExporting, setExcelExporting] = useState(false)
  const [excelError, setExcelError] = useState(null)

  useEffect(() => {
    loadSettings().then(setSettings)
  }, [])

  async function handleSave() {
    await saveSettings(settings)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  async function handleExcelExport() {
    setExcelError(null)
    setExcelExporting(true)
    try {
      const count = await exportToExcel()
      if (count === 0) {
        setExcelError('当前没有可导出的交易记录')
      }
    } catch (err) {
      console.error(err)
      setExcelError(err.message || '导出失败')
    } finally {
      setExcelExporting(false)
    }
  }

  async function handleClearAll() {
    await clearAllTrades()
    setConfirmClear(false)
    onDataChange?.()
    alert('所有交易记录已清空')
  }

  async function handleResetSystems() {
    if (!confirm('确认将交易系统重置为默认配置？')) return
    await resetSystems()
    alert('交易系统已重置为默认')
  }

  return (
    <div>
      <header className="page-header">
        <div className="page-header-meta">
          <div className="page-header-kicker">Settings · 设置</div>
          <h1>系统设置</h1>
        </div>
      </header>

      <section className="section">
        <h2 className="section-title">自动提醒</h2>
        <div className="card">
          <label className="checklist-item" style={{ cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={settings.enable_auto_reminder}
              onChange={(e) => setSettings({ ...settings, enable_auto_reminder: e.target.checked })}
              style={{ width: 18, height: 18, accentColor: 'var(--accent-amber)' }}
            />
            <span className="checklist-text">启用定时自检提醒（持仓时仪表盘会自动提醒）</span>
          </label>

          <div className="form-group mt-4">
            <label className="form-label">提醒间隔（分钟）</label>
            <div className="row">
              <input
                type="range"
                min={5}
                max={60}
                step={5}
                value={settings.reminder_interval_minutes}
                onChange={(e) => setSettings({ ...settings, reminder_interval_minutes: Number(e.target.value) })}
                style={{ flex: 1, accentColor: 'var(--accent-amber)' }}
              />
              <span className="mono text-amber" style={{ minWidth: 60, textAlign: 'right', fontSize: 16 }}>
                {settings.reminder_interval_minutes} 分钟
              </span>
            </div>
            <div className="form-help">持仓后每隔多少分钟提醒你进行逻辑自检</div>
          </div>
        </div>
      </section>

      <section className="section">
        <h2 className="section-title">风控</h2>
        <div className="card">
          <div className="form-group">
            <label className="form-label">连续亏损预警阈值</label>
            <div className="row">
              <input
                type="range"
                min={2}
                max={10}
                step={1}
                value={settings.max_consecutive_losses}
                onChange={(e) => setSettings({ ...settings, max_consecutive_losses: Number(e.target.value) })}
                style={{ flex: 1, accentColor: 'var(--accent-amber)' }}
              />
              <span className="mono text-amber" style={{ minWidth: 60, textAlign: 'right', fontSize: 16 }}>
                {settings.max_consecutive_losses} 笔
              </span>
            </div>
            <div className="form-help">连续亏损达到此数量后，锁定新建交易入口</div>
          </div>

          <div className="form-group">
            <label className="form-label">每日最大亏损限额（0 = 不限制）</label>
            <input
              type="number"
              step="50"
              className="form-input mono"
              value={settings.daily_loss_limit}
              onChange={(e) => setSettings({ ...settings, daily_loss_limit: Number(e.target.value) })}
            />
            <div className="form-help">今日亏损达到此金额后，建议停止交易</div>
          </div>
        </div>
      </section>

      <div className="row mb-5">
        <button className="btn btn-primary" onClick={handleSave}>
          <Save size={14} /> 保存设置
        </button>
        {saved && <span className="text-win mono" style={{ fontSize: 12 }}>✓ 已保存</span>}
      </div>

      <section className="section">
        <h2 className="section-title">导出到 Excel</h2>
        <div className="card">
          <div className="row-between" style={{ flexWrap: 'wrap', gap: 12 }}>
            <div style={{ flex: 1, minWidth: 220 }}>
              <div style={{ fontWeight: 500 }}>导出带截图的 Excel 文件</div>
              <div className="text-muted" style={{ fontSize: 12, marginTop: 2, lineHeight: 1.5 }}>
                生成一份 <span className="mono">.xlsx</span> 文件，每笔交易一行，包含所有字段、评分、以及<span className="text-amber">嵌入的交易截图</span>（Excel 里能直接看到）。
                <br />
                可以放到 Google Drive / OneDrive / iCloud 同步文件夹实现云备份。
              </div>
            </div>
            <button
              className="btn btn-primary"
              onClick={handleExcelExport}
              disabled={excelExporting}
            >
              {excelExporting ? (
                <>
                  <Loader2 size={14} className="spin" /> 导出中…
                </>
              ) : (
                <>
                  <FileSpreadsheet size={14} /> 导出 Excel
                </>
              )}
            </button>
          </div>

          {excelError && (
            <div className="banner banner-warning mt-4" style={{ marginBottom: 0 }}>
              <AlertTriangle className="banner-icon" size={16} />
              <div className="banner-body" style={{ fontSize: 12 }}>{excelError}</div>
            </div>
          )}

          <div
            className="text-muted mono mt-4"
            style={{ fontSize: 11, lineHeight: 1.6, paddingTop: 12, borderTop: '1px dashed var(--border-subtle)' }}
          >
            💡 截图多时，导出可能需要几秒到几十秒。大截图会自动等比压缩以控制文件大小。
          </div>
        </div>
      </section>

      <section className="section">
        <h2 className="section-title">数据管理</h2>
        <div className="card">
          <div className="row-between mb-4" style={{ flexWrap: 'wrap', gap: 12 }}>
            <div>
              <div style={{ fontWeight: 500 }}>导出全部数据</div>
              <div className="text-muted" style={{ fontSize: 12, marginTop: 2 }}>
                包含交易记录、系统配置、设置，保存为 JSON 文件
              </div>
            </div>
            <button className="btn" onClick={downloadJSON}>
              <Download size={14} /> 导出备份
            </button>
          </div>

          <div
            className="row-between mb-4"
            style={{ flexWrap: 'wrap', gap: 12, padding: '16px 0', borderTop: '1px dashed var(--border-subtle)' }}
          >
            <div>
              <div style={{ fontWeight: 500 }}>重置交易系统</div>
              <div className="text-muted" style={{ fontSize: 12, marginTop: 2 }}>
                恢复为默认的 4 套系统（会覆盖现有自定义配置）
              </div>
            </div>
            <button className="btn" onClick={handleResetSystems}>
              <RotateCcw size={14} /> 重置
            </button>
          </div>

          <div
            className="row-between"
            style={{ flexWrap: 'wrap', gap: 12, padding: '16px 0', borderTop: '1px dashed var(--border-subtle)' }}
          >
            <div>
              <div style={{ fontWeight: 500, color: 'var(--color-loss)' }}>清空所有交易记录</div>
              <div className="text-muted" style={{ fontSize: 12, marginTop: 2 }}>
                删除所有交易记录和截图 · 此操作不可撤销
              </div>
            </div>
            <button className="btn btn-loss" onClick={() => setConfirmClear(true)}>
              <Trash2 size={14} /> 清空
            </button>
          </div>

          {confirmClear && (
            <div className="banner banner-warning mt-4">
              <AlertTriangle className="banner-icon" size={18} />
              <div className="banner-body">
                <div className="banner-title">确认清空所有交易记录？此操作不可撤销！</div>
                <div className="row mt-3">
                  <button className="btn btn-loss" onClick={handleClearAll}>确认清空</button>
                  <button className="btn btn-ghost" onClick={() => setConfirmClear(false)}>取消</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
