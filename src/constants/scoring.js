// 6 个评分维度，总分 100
export const SCORE_DIMENSIONS = {
  system_fit: {
    label: '系统契合度',
    weight: 20,
    description: '本笔交易是否严格落在已定义的交易系统内',
  },
  entry_timing: {
    label: '入场时机',
    weight: 20,
    description: '入场点是否精准（不抢、不追）',
  },
  trend_alignment: {
    label: '趋势方向',
    weight: 15,
    description: '是否与更大周期趋势一致',
  },
  risk_reward: {
    label: '盈亏比',
    weight: 15,
    description: '潜在回报 / 风险 是否合理（至少 1.5）',
  },
  execution: {
    label: '执行纪律',
    weight: 15,
    description: '是否按计划执行（止损/止盈严格遵守）',
  },
  patience: {
    label: '耐心等待',
    weight: 15,
    description: '是否等到信号成熟再入场，未冲动交易',
  },
}

// 入场检查清单
export const ENTRY_CHECKLIST = [
  '这笔交易是否在我已定义的系统内？',
  '当前趋势方向是否已经明确？',
  '我是否等到了完整的入场信号？',
  '止损位是否明确且合理？',
  '盈亏比是否至少 1.5？',
  '我是否处在可以专注看盘的状态？',
]
