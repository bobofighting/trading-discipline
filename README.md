# 交易纪律系统 · Trading Discipline

> **纪律是盈利的基石。** 
> 给认真交易者的本地化纪律执行工具 — 不下单，不联网，只负责让你停下来想清楚。

---

## 🎯 这是什么

一个运行在浏览器里的**交易纪律管理系统**。它不帮你找信号、不帮你下单、不连接任何券商 API。它只做一件事：

**让你在下单前多想 10 秒，在持仓中反复回头看逻辑，在每笔结束后诚实评分。**

所有数据存在你浏览器里 — 不上传服务器，不经过任何第三方。

## ❌ 不适合谁

- 纯量化交易者（用不上）
- 想找"稳赢公式"的人（这工具只会让你更清楚自己的问题）
- 不愿意记录、不愿意复盘的人

## ✅ 适合谁

- 期货 / 股票 / 加密货币 / 外汇的**主观交易者**
- 做日内或波段，有自己的交易系统
- 经常情绪化下单，想强制自己走流程
- 想认真复盘但一直没坚持下来

---

## 核心功能

### 🧱 纪律强制

- **入场 6 项检查清单** — 不勾齐不给下单
- **策略模板系统** — 针对 ES / MES / NQ / MNQ 的 12 个预置模板
- **连续亏损锁定** — 连亏 N 笔自动锁新建入口，强制冷静
- **每日亏损限额** — 触发后提示停手

### ⚡ 录入友好

- **极速模式** — 10 秒录完一笔（选模板 → 填 3 个价格 → 粘图）
- **剪贴板粘贴** — `Cmd / Ctrl + V` 直接粘 TradingView 截图，不用选文件
- **完整模式** — 新人或重要单子用，字段全录
- **预设品种** — ES / MES / NQ / MNQ 下拉一选就好

### 📊 持仓中的自律

- **逻辑自检页** — 高亮显示你当时写的入场逻辑，判断是否仍成立
- **定时提醒** — 默认每 15 分钟提醒一次自检（可调）
- **盘中截图** — 持仓期间随时 `Cmd + V` 留档当下行情

### 📈 复盘与统计

- **6 维度评分** — 关单时给这笔打分：系统契合 / 入场时机 / 趋势方向 / 盈亏比 / 执行纪律 / 耐心
- **权益曲线** — 按时间累计盈亏可视化
- **盈亏比分析** — 平均盈 / 平均亏 / Profit Factor
- **按策略分组** — 看哪些子系统真的在赚钱
- **顺势 vs 逆势** — 分开统计胜率和总盈亏，认清自己的能力边界
- **高分亏损 / 低分盈利** — 警示你是"流程对了但运气差"还是"侥幸获利"

### 💾 数据与导出

- **Excel 导出（嵌入截图）** — 一键生成 .xlsx，截图直接显示在单元格里
- **JSON 完整备份** — 导出全部数据，可放 iCloud / Google Drive 同步
- **CSV 导出** — 纯文本表格，方便导入其他工具
- **完全本地** — 没有任何网络请求上传你的数据

---

## 🚀 快速开始

### 小白版（3 步，约 10 分钟）

**1. 装 Node.js**

去 [nodejs.org](https://nodejs.org)，点绿色 **LTS** 版本下载，双击安装（一路 Next / Continue）。

**2. 下载代码**

点本页右上角绿色 **Code 按钮** → **Download ZIP** → 解压到任意位置（比如桌面）。

**3. 打开终端跑两句**

- Mac: Launchpad 搜 "终端" 打开
- Windows: 开始菜单搜 "PowerShell" 打开

```bash
cd 解压后的文件夹路径
npm install
npm run dev
```

> 💡 路径有空格？用双引号包起来：`cd "My Folder/trading-discipline"`

浏览器会自动打开 `http://localhost:5173`，看到深色界面就成功了。

**以后每天用只要**：

```bash
cd 你的项目文件夹
npm run dev
```

（不用再 install，那个只是第一次需要）

---

### 开发者版

```bash
git clone https://github.com/bobofighting/trading-discipline.git
cd trading-discipline
npm install
npm run dev
```

**技术栈**：React 18 · Vite 5 · React Router 6 · Recharts · ExcelJS · IndexedDB (idb) · Lucide icons

**构建生产版本**：

```bash
npm run build   # 输出到 dist/
npm run preview # 本地预览 build 产物
```

---

## 💾 数据在哪？

所有数据存在你**浏览器的 IndexedDB** 里：

- 交易记录、系统配置、设置、截图（二进制图片）
- **完全本地**，不上传任何服务器
- 容量够大（GB 级别），不用担心截图堆积
- ⚠️ **数据和浏览器绑定** — 换浏览器或清浏览器数据会丢

**强烈建议**：定期在【设置】页点 **导出备份 JSON** 或 **导出 Excel**，存到 iCloud / Google Drive / OneDrive。

---

## 🗂 项目结构

```
trading-discipline/
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── main.jsx                  # React 入口
    ├── App.jsx                   # 主路由 + 侧边栏
    ├── styles/index.css          # 全局设计系统
    ├── pages/
    │   ├── Dashboard.jsx           # 仪表盘 + 关单弹窗
    │   ├── NewTrade.jsx            # 新建交易（极速/完整双模式）
    │   ├── LogicCheck.jsx          # 持仓逻辑自检
    │   ├── TradeHistory.jsx        # 历史交易 + 筛选排序
    │   ├── Statistics.jsx          # 统计分析 + 权益曲线
    │   ├── SystemManagement.jsx    # 交易系统管理
    │   ├── TemplateManagement.jsx  # 策略模板管理
    │   └── Settings.jsx            # 系统设置 + Excel 导出
    ├── components/               # 复用组件
    ├── utils/
    │   ├── storage.js              # IndexedDB 存储层
    │   ├── helpers.js              # 业务辅助函数
    │   └── excelExport.js          # Excel 导出 + 截图嵌入
    ├── hooks/
    │   └── useClipboardPaste.js    # 剪贴板粘贴 hook
    └── constants/
        ├── systems.js              # 默认交易系统定义
        ├── scoring.js              # 评分维度配置
        └── templates.js            # 预置策略模板
```

---

## ❓ 常见问题

**Q：为什么要做这个？市面上不是有很多交易日志工具？**

A：我要的是**强制流程**，不是"事后记账"。大部分工具只让你录入结果，这个在下单前就强制你走检查清单，持仓中不断拉你回来看逻辑。重点不在"记录"，在"让你无法偷懒"。

**Q：能连接券商自动拉单吗？**

A：不能，也不会做。这是有意的设计 — 一旦自动拉单，流程就退化成"事后记账"，纪律效果归零。

**Q：Windows 能用吗？**

A：能。纯浏览器应用，所有主流浏览器（Chrome / Edge / Safari / Firefox）都行。

**Q：手机能用吗？**

A：启动后终端会显示 `Network: http://192.168.x.x:5173`，同一 WiFi 下手机浏览器打开就能用。但录入还是电脑方便。

**Q：能多人用 / 云同步吗？**

A：不能 — 数据存浏览器，每人每浏览器独立。这是**单人工具**。想云同步就定期导出 Excel / JSON 放 Drive。

**Q：npm install 很慢？**

A：国内切国内镜像：`npm config set registry https://registry.npmmirror.com`

**Q：我改了代码想 fork 一份？**

A：随便 fork，MIT License。改出有意思的版本欢迎发 Issue 分享。

---

## 🙏 反馈与贡献

- 遇到 bug → 发 [Issue](https://github.com/bobofighting/trading-discipline/issues)
- 想加功能 → 先发 Issue 聊聊思路
- 改好了直接提 PR

---

## 📄 License

MIT — 随便改、随便用、随便 fork。

---

<p align="center"><em>纪律是盈利的基石。</em></p>
