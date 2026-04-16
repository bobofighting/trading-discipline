# 交易纪律系统 — React 版

基于 React + Vite 的本地交易纪律执行系统，完全离线运行，数据存储在浏览器 IndexedDB 中。

---

## 🚀 快速开始

### 前置条件

需要 **Node.js 18+**。在终端检查：

```bash
node --version
```

如果没有安装，去 [nodejs.org](https://nodejs.org) 下载 LTS 版本安装。

### 第一次运行

在项目文件夹里打开终端，依次执行：

```bash
# 1. 安装依赖（只需一次）
npm install

# 2. 启动开发服务器
npm run dev
```

浏览器会自动打开 `http://localhost:5173`，看到应用就说明跑起来了。

---

## 📦 打包成静态文件（可选）

```bash
npm run build
```

打包后的文件在 `dist/` 文件夹。

```bash
npm run preview
```

可以本地预览 build 后的效果。

---

## ⏹ 停止运行

在终端按 `Ctrl + C` 停止开发服务器。

---

## 🗂 项目结构

```
trading_discipline_react/
├── index.html              # 入口 HTML
├── package.json            # 依赖配置
├── vite.config.js          # Vite 配置
├── src/
│   ├── main.jsx            # React 入口
│   ├── App.jsx             # 主应用（路由 + 侧边栏）
│   ├── styles/
│   │   └── index.css       # 全局样式（设计系统）
│   ├── pages/              # 页面组件
│   │   ├── Dashboard.jsx       # 仪表盘
│   │   ├── NewTrade.jsx        # 新建交易
│   │   ├── LogicCheck.jsx      # 逻辑自检
│   │   ├── TradeHistory.jsx    # 交易记录
│   │   ├── Statistics.jsx      # 统计分析
│   │   ├── SystemManagement.jsx # 系统管理
│   │   └── Settings.jsx        # 设置
│   ├── components/         # 可复用组件
│   │   ├── ScoreBar.jsx
│   │   ├── StatCard.jsx
│   │   └── Screenshot.jsx
│   ├── utils/              # 工具函数
│   │   ├── storage.js          # IndexedDB 存储层
│   │   └── helpers.js          # 业务辅助
│   └── constants/          # 常量定义
│       ├── systems.js
│       └── scoring.js
```

---

## 💾 数据存储

所有数据存在浏览器的 **IndexedDB** 里：
- 交易记录
- 交易系统配置
- 系统设置
- 截图（二进制图片）

**特点**：
- 完全本地，不上传任何服务器
- 容量大（GB 级别），能存很多截图
- 数据和浏览器绑定 — 换浏览器或清理浏览器数据会丢失

**备份建议**：定期在【设置】页面点击「导出备份」，生成 JSON 文件保存到本地或云盘。

---

## 🎨 功能一览

| 页面 | 功能 |
|------|------|
| 仪表盘 | 今日统计、持仓监控、定时提醒、连续亏损锁定、关单评分 |
| 新建交易 | 6 项入场检查清单、完整交易表单、盈亏比计算、截图上传 |
| 逻辑自检 | 高亮入场逻辑、一键确认、超时提醒、历史记录 |
| 交易记录 | 多维筛选排序、展开详情、CSV 导出 |
| 统计分析 | 胜率盈亏比、权益曲线、评分分析、按策略 / 顺势分组 |
| 系统管理 | 增删交易系统和子策略 |
| 设置 | 提醒间隔、连续亏损阈值、数据导出与清空、**Google Drive 同步** |

---

## ☁️ Google Drive 同步（可选）

可以把所有交易数据（包括截图）同步到你的 Google Drive，在 Google Sheets 里查看，截图直接嵌入单元格。

首次使用需要在 Google Cloud Console 做一次性配置，约 10-15 分钟。详见 [docs/GDRIVE_SETUP.md](docs/GDRIVE_SETUP.md)。

---

## 📋 截图粘贴

在【新建交易】页面，可直接用 `Cmd + V`（Mac）或 `Ctrl + V`（Windows）把剪贴板里的截图粘贴进来，不需要先存文件再上传。

---

## 🔧 常见问题

**Q: 第一次跑 `npm install` 很慢？**
A: 国内可以切换镜像：`npm config set registry https://registry.npmmirror.com`

**Q: 端口 5173 被占用？**
A: Vite 会自动换一个端口，看终端输出提示。

**Q: 为什么数据不见了？**
A: 检查是否清理过浏览器数据，或者换了浏览器。定期导出备份是最稳妥的。

**Q: 能不能在手机上用？**
A: 同一局域网下，手机浏览器访问 `http://你电脑的局域网IP:5173` 就能用。

---

*纪律是盈利的基石。*
