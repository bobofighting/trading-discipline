import { openDB } from 'idb'
import { DEFAULT_SYSTEMS, DEFAULT_SETTINGS } from '../constants/systems'
import { DEFAULT_TEMPLATES } from '../constants/templates'

const DB_NAME = 'trading-discipline'
const DB_VERSION = 1

const STORE_TRADES = 'trades'
const STORE_KV = 'kv'
const STORE_SCREENSHOTS = 'screenshots'

async function db() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_TRADES)) {
        db.createObjectStore(STORE_TRADES, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(STORE_KV)) {
        db.createObjectStore(STORE_KV)
      }
      if (!db.objectStoreNames.contains(STORE_SCREENSHOTS)) {
        db.createObjectStore(STORE_SCREENSHOTS)
      }
    },
  })
}

/* ============================================================
   Trades
   ============================================================ */

export async function loadTrades() {
  const d = await db()
  return (await d.getAll(STORE_TRADES)) || []
}

export async function loadTrade(id) {
  const d = await db()
  return d.get(STORE_TRADES, id)
}

export async function saveTrade(trade) {
  const d = await db()
  await d.put(STORE_TRADES, trade)
  return trade
}

export async function deleteTrade(id) {
  const d = await db()
  // 同时删除截图
  const trade = await d.get(STORE_TRADES, id)
  if (trade && trade.screenshots) {
    for (const sid of trade.screenshots) {
      await d.delete(STORE_SCREENSHOTS, sid)
    }
  }
  await d.delete(STORE_TRADES, id)
}

export async function clearAllTrades() {
  const d = await db()
  await d.clear(STORE_TRADES)
  await d.clear(STORE_SCREENSHOTS)
}

/* ============================================================
   Systems
   ============================================================ */

export async function loadSystems() {
  const d = await db()
  const s = await d.get(STORE_KV, 'systems')
  if (!s) {
    await d.put(STORE_KV, DEFAULT_SYSTEMS, 'systems')
    return DEFAULT_SYSTEMS
  }
  return s
}

export async function saveSystems(systems) {
  const d = await db()
  await d.put(STORE_KV, systems, 'systems')
}

export async function resetSystems() {
  const d = await db()
  await d.put(STORE_KV, DEFAULT_SYSTEMS, 'systems')
}

/* ============================================================
   Settings
   ============================================================ */

export async function loadSettings() {
  const d = await db()
  const s = await d.get(STORE_KV, 'settings')
  if (!s) {
    await d.put(STORE_KV, DEFAULT_SETTINGS, 'settings')
    return DEFAULT_SETTINGS
  }
  return { ...DEFAULT_SETTINGS, ...s }
}

export async function saveSettings(settings) {
  const d = await db()
  await d.put(STORE_KV, settings, 'settings')
}

/* ============================================================
   Templates
   ============================================================ */

export async function loadTemplates() {
  const d = await db()
  const t = await d.get(STORE_KV, 'templates')
  if (!t) {
    await d.put(STORE_KV, DEFAULT_TEMPLATES, 'templates')
    return DEFAULT_TEMPLATES
  }
  return t
}

export async function saveTemplates(templates) {
  const d = await db()
  await d.put(STORE_KV, templates, 'templates')
}

export async function resetTemplates() {
  const d = await db()
  await d.put(STORE_KV, DEFAULT_TEMPLATES, 'templates')
}

/* ============================================================
   Screenshots
   ============================================================ */

export async function saveScreenshot(blob) {
  const d = await db()
  const id = 'ss_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
  await d.put(STORE_SCREENSHOTS, blob, id)
  return id
}

export async function loadScreenshot(id) {
  const d = await db()
  return d.get(STORE_SCREENSHOTS, id)
}

export async function deleteScreenshot(id) {
  const d = await db()
  await d.delete(STORE_SCREENSHOTS, id)
}

/* ============================================================
   Export
   ============================================================ */

export async function downloadCSV(trades) {
  const headers = [
    'date', 'system', 'subsystem', 'instrument', 'direction', 'trade_type',
    'entry_mode', 'background', 'trend_alignment',
    'entry_price', 'exit_price', 'stop_loss', 'take_profit',
    'entry_time', 'exit_time', 'exit_method',
    'pnl', 'result', 'total_score', 'status', 'notes',
  ]
  const escape = (v) => {
    if (v === null || v === undefined) return ''
    const s = String(v).replace(/"/g, '""')
    return /[",\n]/.test(s) ? `"${s}"` : s
  }
  const rows = trades.map((t) => headers.map((h) => escape(t[h])).join(','))
  const csv = ['\uFEFF' + headers.join(','), ...rows].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  triggerDownload(blob, `trades_${new Date().toISOString().slice(0, 10)}.csv`)
}

export async function downloadJSON() {
  const d = await db()
  const trades = await d.getAll(STORE_TRADES)
  const systems = await d.get(STORE_KV, 'systems')
  const settings = await d.get(STORE_KV, 'settings')

  const data = {
    export_time: new Date().toISOString(),
    version: 1,
    trades,
    systems,
    settings,
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  })
  triggerDownload(blob, `trading_backup_${new Date().toISOString().slice(0, 10)}.json`)
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
