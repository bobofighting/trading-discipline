import { useEffect, useState } from 'react'
import { NavLink, Routes, Route, Navigate } from 'react-router-dom'
import {
  LayoutDashboard, PlusCircle, Activity, History, BarChart3, Layers, Settings as SettingsIcon, Zap,
} from 'lucide-react'
import Dashboard from './pages/Dashboard'
import NewTrade from './pages/NewTrade'
import LogicCheck from './pages/LogicCheck'
import TradeHistory from './pages/TradeHistory'
import Statistics from './pages/Statistics'
import SystemManagement from './pages/SystemManagement'
import TemplateManagement from './pages/TemplateManagement'
import Settings from './pages/Settings'

const NAV_ITEMS = [
  {
    group: '交易',
    items: [
      { path: '/', icon: LayoutDashboard, label: '仪表盘' },
      { path: '/new-trade', icon: PlusCircle, label: '新建交易' },
      { path: '/logic-check', icon: Activity, label: '逻辑自检' },
    ],
  },
  {
    group: '分析',
    items: [
      { path: '/history', icon: History, label: '历史交易' },
      { path: '/statistics', icon: BarChart3, label: '数据分析' },
    ],
  },
  {
    group: '配置',
    items: [
      { path: '/systems', icon: Layers, label: '系统管理' },
      { path: '/templates', icon: Zap, label: '模板管理' },
      { path: '/settings', icon: SettingsIcon, label: '设置' },
    ],
  },
]

export default function App() {
  const [refreshKey, setRefreshKey] = useState(0)
  const onDataChange = () => setRefreshKey((k) => k + 1)

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="sidebar-brand-title">交易纪律系统</div>
          <div className="sidebar-brand-sub">Discipline · V2</div>
        </div>
        <nav>
          {NAV_ITEMS.map((group) => (
            <div key={group.group}>
              <div className="nav-group-title">{group.group}</div>
              {group.items.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/'}
                    className={({ isActive }) =>
                      `nav-item ${isActive ? 'active' : ''}`
                    }
                  >
                    <Icon className="nav-item-icon" size={16} />
                    <span>{item.label}</span>
                  </NavLink>
                )
              })}
            </div>
          ))}
        </nav>
      </aside>
      <main className="main-content" key={refreshKey}>
        <Routes>
          <Route path="/" element={<Dashboard onDataChange={onDataChange} />} />
          <Route path="/new-trade" element={<NewTrade onDataChange={onDataChange} />} />
          <Route path="/logic-check" element={<LogicCheck onDataChange={onDataChange} />} />
          <Route path="/history" element={<TradeHistory />} />
          <Route path="/statistics" element={<Statistics />} />
          <Route path="/systems" element={<SystemManagement />} />
          <Route path="/templates" element={<TemplateManagement />} />
          <Route path="/settings" element={<Settings onDataChange={onDataChange} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}
