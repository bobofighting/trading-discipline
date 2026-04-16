// 默认交易系统（用户可在系统管理页修改）
export const DEFAULT_SYSTEMS = {
  '1. 趋势跟随系统': {
    subsystems: {
      '1.1 突破回调': {
        description: '趋势形成后，回调到关键均线或前高/前低附近顺势入场',
      },
      '1.2 趋势 Always In': {
        description: '在强趋势中，沿趋势方向的小幅回撤处加仓或建仓',
      },
      '1.3 趋势延续': {
        description: '趋势通道内，回撤至通道下沿（多头）或上沿（空头）入场',
      },
    },
  },
  '2. 区间交易系统': {
    subsystems: {
      '2.1 区间边界': {
        description: '震荡区间的上沿做空、下沿做多',
      },
      '2.2 区间假突破': {
        description: '假突破区间边界后的反向入场',
      },
    },
  },
  '3. 反转交易系统': {
    subsystems: {
      '3.1 关键位反转': {
        description: '重要支撑/阻力位形成反转形态后入场',
      },
      '3.2 衰竭反转': {
        description: '趋势末端出现衰竭信号后的反向入场',
      },
    },
  },
  '4. 突破交易系统': {
    subsystems: {
      '4.1 箱体突破': {
        description: '价格有效突破整理箱体后顺势入场',
      },
      '4.2 关键位突破': {
        description: '突破前高/前低/趋势线后入场',
      },
    },
  },
}

export const DEFAULT_SETTINGS = {
  enable_auto_reminder: true,
  reminder_interval_minutes: 15,
  max_consecutive_losses: 3,
  daily_loss_limit: 0,
  new_trade_mode: 'quick', // 'quick' | 'full' - 新建交易默认模式
  default_template_id: null, // 快速模式默认套用的模板 id
}

// 常用品种预设（美股指数期货）
export const COMMON_INSTRUMENTS = ['ES', 'MES', 'NQ', 'MNQ']
