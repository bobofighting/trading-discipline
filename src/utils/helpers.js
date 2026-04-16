// 格式化盈亏
export function formatPnL(num) {
  const n = Number(num) || 0
  const sign = n > 0 ? '+' : n < 0 ? '-' : ''
  const abs = Math.abs(n)
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return `${sign}${formatted}`
}

// 盈亏对应的样式类
export function pnlClass(num) {
  const n = Number(num) || 0
  if (n > 0) return 'text-win'
  if (n < 0) return 'text-loss'
  return ''
}

// 计算最大连胜与最大连亏
export function computeStreak(trades) {
  // trades 必须按时间顺序排序
  const sorted = [...trades].sort((a, b) =>
    (a.exit_time || '').localeCompare(b.exit_time || '')
  )
  let maxWin = 0
  let maxLoss = 0
  let curWin = 0
  let curLoss = 0
  for (const t of sorted) {
    if (t.result === '盈利') {
      curWin++
      curLoss = 0
      if (curWin > maxWin) maxWin = curWin
    } else if (t.result === '亏损') {
      curLoss++
      curWin = 0
      if (curLoss > maxLoss) maxLoss = curLoss
    } else {
      // 打平 不算连胜/连亏
      curWin = 0
      curLoss = 0
    }
  }
  return { maxWin, maxLoss }
}

// 当前连续亏损数（从最新往前数，遇到非亏损停止）
export function currentLossStreak(trades) {
  const closed = trades
    .filter((t) => t.status === '已结束')
    .sort((a, b) => (b.exit_time || '').localeCompare(a.exit_time || ''))
  let streak = 0
  for (const t of closed) {
    if (t.result === '亏损') streak++
    else break
  }
  return streak
}

// 计算盈亏比（根据入场/止损/止盈）
export function calcRiskReward(entry, stopLoss, takeProfit, direction) {
  const e = Number(entry)
  const s = Number(stopLoss)
  const tp = Number(takeProfit)
  if (!e || !s || !tp) return null

  let risk, reward
  if (direction === '多') {
    risk = e - s
    reward = tp - e
  } else {
    risk = s - e
    reward = e - tp
  }
  if (risk <= 0) return null
  return (reward / risk).toFixed(2)
}

// 生成 ID
export function genId() {
  return (
    Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
  )
}

// 当前时间 "YYYY-MM-DD HH:mm"
export function nowStr() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`
}

// 当前日期 "YYYY-MM-DD"
export function todayStr() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// 相对时间（"3 分钟前" 之类）
export function timeAgo(timeStr) {
  if (!timeStr) return ''
  const ts = new Date(timeStr.replace(' ', 'T')).getTime()
  if (isNaN(ts)) return timeStr
  const diff = Math.floor((Date.now() - ts) / 1000)
  if (diff < 60) return `${diff} 秒前`
  if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前`
  if (diff < 86400) return `${Math.floor(diff / 3600)} 小时前`
  return `${Math.floor(diff / 86400)} 天前`
}
