import ExcelJS from 'exceljs'
import { loadTrades, loadScreenshot } from './storage'
import { SCORE_DIMENSIONS } from '../constants/scoring'

// 截图在 Excel 里的显示尺寸（像素）
const IMG_WIDTH = 240
const IMG_HEIGHT = 160
const IMG_SPACING = 10 // 多张截图之间的纵向间距

// 单元格列宽约等于字符数 * 7 像素；一张 240px 图覆盖约 35 字符宽度
const SCREENSHOT_COL_WIDTH = 38

/**
 * 将 Blob 压缩并转成 Excel 能嵌入的 base64/ArrayBuffer
 * 用 canvas 重绘控制尺寸，避免原图太大导致 xlsx 文件巨大
 */
async function blobToSizedArrayBuffer(blob, maxW = 800, maxH = 600) {
  const img = await new Promise((resolve, reject) => {
    const i = new Image()
    const url = URL.createObjectURL(blob)
    i.onload = () => {
      URL.revokeObjectURL(url)
      resolve(i)
    }
    i.onerror = (e) => {
      URL.revokeObjectURL(url)
      reject(e)
    }
    i.src = url
  })

  // 等比缩放到 maxW/maxH 以内
  let { width, height } = img
  const ratio = Math.min(maxW / width, maxH / height, 1)
  width = Math.round(width * ratio)
  height = Math.round(height * ratio)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  ctx.drawImage(img, 0, 0, width, height)

  const resizedBlob = await new Promise((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png', 0.85)
  )
  const buffer = await resizedBlob.arrayBuffer()
  return { buffer, width, height }
}

/**
 * 主入口：导出所有已结束交易到 xlsx，截图嵌入到"截图"列
 * @returns 导出的交易数量
 */
export async function exportToExcel() {
  const allTrades = await loadTrades()
  const trades = allTrades
    .filter((t) => t.status === '已结束')
    .sort((a, b) => (b.exit_time || '').localeCompare(a.exit_time || ''))

  if (trades.length === 0) {
    return 0
  }

  const workbook = new ExcelJS.Workbook()
  workbook.creator = '交易纪律系统'
  workbook.created = new Date()

  const sheet = workbook.addWorksheet('交易记录', {
    views: [{ state: 'frozen', ySplit: 1 }], // 冻结首行
  })

  // 列定义
  const columns = [
    { header: '日期', key: 'date', width: 12 },
    { header: '系统', key: 'system', width: 20 },
    { header: '子策略', key: 'subsystem', width: 22 },
    { header: '品种', key: 'instrument', width: 12 },
    { header: '方向', key: 'direction', width: 8 },
    { header: '类型', key: 'trade_type', width: 10 },
    { header: '入场方式', key: 'entry_mode', width: 10 },
    { header: '市场背景', key: 'background', width: 10 },
    { header: '趋势对齐', key: 'trend_alignment', width: 10 },
    { header: '入场价', key: 'entry_price', width: 12 },
    { header: '止损', key: 'stop_loss', width: 12 },
    { header: '止盈', key: 'take_profit', width: 12 },
    { header: '出场价', key: 'exit_price', width: 12 },
    { header: '入场时间', key: 'entry_time', width: 18 },
    { header: '出场时间', key: 'exit_time', width: 18 },
    { header: '出场方式', key: 'exit_method', width: 10 },
    { header: '盈亏', key: 'pnl', width: 12 },
    { header: '结果', key: 'result', width: 8 },
    { header: '综合评分', key: 'total_score', width: 10 },
  ]

  // 把每个评分维度作为独立列
  for (const [key, dim] of Object.entries(SCORE_DIMENSIONS)) {
    columns.push({
      header: dim.label,
      key: `score_${key}`,
      width: 10,
    })
  }

  columns.push(
    { header: '入场逻辑', key: 'entry_logic', width: 40 },
    { header: '复盘笔记', key: 'notes', width: 40 },
    { header: '自检次数', key: 'check_count', width: 10 },
    { header: '逻辑失效次数', key: 'check_invalid', width: 12 },
    { header: '截图', key: 'screenshots', width: SCREENSHOT_COL_WIDTH },
  )

  sheet.columns = columns

  // 表头样式
  const headerRow = sheet.getRow(1)
  headerRow.font = { name: 'Menlo', bold: true, color: { argb: 'FFFFFFFF' } }
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF1A1A1E' },
  }
  headerRow.alignment = { vertical: 'middle', horizontal: 'center' }
  headerRow.height = 24

  // 找到"截图"列的列号（从 1 开始）
  const screenshotColNumber = columns.findIndex((c) => c.key === 'screenshots') + 1

  // 数据行
  for (let i = 0; i < trades.length; i++) {
    const t = trades[i]
    const checkCount = (t.logic_checks || []).length
    const checkInvalid = (t.logic_checks || []).filter((c) => c.result === '逻辑失效').length

    const rowData = {
      date: t.date,
      system: t.system,
      subsystem: t.subsystem,
      instrument: t.instrument,
      direction: t.direction,
      trade_type: t.trade_type,
      entry_mode: t.entry_mode,
      background: t.background,
      trend_alignment: t.trend_alignment,
      entry_price: t.entry_price,
      stop_loss: t.stop_loss,
      take_profit: t.take_profit,
      exit_price: t.exit_price,
      entry_time: t.entry_time,
      exit_time: t.exit_time,
      exit_method: t.exit_method,
      pnl: t.pnl,
      result: t.result,
      total_score: t.total_score,
      entry_logic: t.entry_logic,
      notes: t.notes,
      check_count: checkCount,
      check_invalid: checkInvalid,
      screenshots: '', // 截图在下方单独处理
    }

    for (const [key] of Object.entries(SCORE_DIMENSIONS)) {
      rowData[`score_${key}`] = t.scores?.[key] ?? ''
    }

    const row = sheet.addRow(rowData)
    row.alignment = { vertical: 'top', wrapText: true }

    // 盈亏列着色
    const pnlCell = row.getCell('pnl')
    const pnl = Number(t.pnl) || 0
    if (pnl > 0) {
      pnlCell.font = { color: { argb: 'FF059669' }, bold: true }
    } else if (pnl < 0) {
      pnlCell.font = { color: { argb: 'FFDC2626' }, bold: true }
    }

    // 结果列着色
    const resultCell = row.getCell('result')
    if (t.result === '盈利') {
      resultCell.font = { color: { argb: 'FF059669' }, bold: true }
    } else if (t.result === '亏损') {
      resultCell.font = { color: { argb: 'FFDC2626' }, bold: true }
    }

    // 处理截图
    const screenshots = t.screenshots || []
    if (screenshots.length === 0) {
      row.height = 60
      continue
    }

    // 预计算行高：图片高度 * 张数 + 间距（转换为 Excel 行高单位，约 0.75）
    const totalImageHeightPx = screenshots.length * IMG_HEIGHT + (screenshots.length - 1) * IMG_SPACING
    row.height = Math.max(totalImageHeightPx * 0.75 + 10, 60)

    // 当前行号（ExcelJS 的行号从 1 开始，表头在第 1 行）
    const rowNumber = row.number

    // 依次把截图嵌入到截图单元格
    let yOffsetPx = 2 // 单元格内起始偏移
    for (const ssId of screenshots) {
      try {
        const blob = await loadScreenshot(ssId)
        if (!blob) continue

        const { buffer, width, height } = await blobToSizedArrayBuffer(blob)

        const imageId = workbook.addImage({
          buffer,
          extension: 'png',
        })

        // 用 ext + tl 方式放置：锚点左上角在截图列、当前行，偏移 y 像素递增
        sheet.addImage(imageId, {
          tl: {
            col: screenshotColNumber - 1 + 0.02, // 列索引从 0 开始，加一点留白
            row: rowNumber - 1 + yOffsetPx / (row.height / 0.75),
          },
          ext: { width, height },
          editAs: 'oneCell',
        })

        yOffsetPx += IMG_HEIGHT + IMG_SPACING
      } catch (err) {
        console.warn('截图嵌入失败:', ssId, err)
      }
    }
  }

  // 生成并下载
  const buf = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `trading_log_${new Date().toISOString().slice(0, 10)}.xlsx`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)

  return trades.length
}
