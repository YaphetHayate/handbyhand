# 决策记录

| # | 决策点 | 备选 | 选择 | 依据（业界/项目） | 理由 |
|---|--------|------|------|------------------|------|
| 1 | 桌面壳框架 | A: Electron（自带 Chromium + Node.js 主进程） / B: Tauri 2（系统 WebView2 + Rust 主进程） | **A：Electron**（用户拍板 2026-12-26） | 业界：VS Code / Notion / Postman / Slack 均基于 Electron；[OEA ADR-009](https://github.com/open-enterprise-architecture/OEA/blob/6ca79710f4af9f07562b54e285b44f5187e96916/adrs/ADR-009-client-app-framework.md) 列为 2026 年两大认真候选。项目：R01 Windows 优先、R17 本地优先；#5 实践环境与 #6 检查需大量进程派生与文件操作；`docs/code-quality.md` 已是 TypeScript 风格 | 真实分叉，经用户确认。选 A 的决定性因素：新装 Windows 零外部运行时依赖（Tauri 在缺 WebView2 的 Win10 LTSC 上"装完没窗口"，见 [DriverUpdater PR #80](https://github.com/KirillGrachev/DriverUpdater/pull/80#1)、[agency-agents-app PR #69](https://github.com/msitarzewski/agency-agents-app/pull/69#1)）；单语言栈让后续 9 个需求的系统操作直接走 Node 生态；Windows 上 Tauri 内存收益实测有限（[linxira 对比](https://raw.githubusercontent.com/Linxira-OS/linxira-knowledge-base/497e50b9e50d1ab0d8b13f0c4aad8dceb7d10f9d/document/frontend-shell-comparison.md) 492.5 vs 433 MB；[bye-electron](https://www.npmjs.com/package/bye-electron#1) 429.8→410.6 MB）。代价：安装包 ~100–170 MB，原生模块升级需重编译 |
| 2 | 前端框架 | React 19 / Vue 3 / Svelte 5 | **React 19 + TypeScript** | 业界：Electron 社区主流，组件库与资料最全；项目：全新仓库无约束 | 不构成走向分叉（#4/#8 均为组件化页面，UX HTML 原型可直接映射）。选 React 因 DEV 代理训练语料最全、`react-router-dom` 的 Hash 路由成熟；Vue 为可接受的落选方案，不冤 |
| 3 | 构建工具链 | electron-vite / Vite 手配三份 / webpack | **electron-vite** | 业界：Electron 官方文档推荐 Vite；electron-vite 一份配置覆盖 main / preload / renderer | 减少三份配置漂移；`@shared` 别名一处声明 |
| 4 | 本地结构化存储 | SQLite（better-sqlite3） / JSON 文件 + 原子写 / IndexedDB | **SQLite WAL** | 业界：桌面本地优先应用事实标准；项目：#4 进度、#8 草稿后续同库 | 单引擎、事务、迁移框架一次建好；JSON 多文件一致性（library ↔ recent 外键）难保证；IndexedDB 在主进程不可用。代价：原生模块重编译（见风险 1） |
| 5 | 渲染层路由 | HashRouter / BrowserRouter + 自定义 `app://` 协议 / MemoryRouter | **HashRouter** | 项目：`file://` 加载，无自定义协议注册 | 零配置、dev/prod 一致、刷新不丢路径；`app://` 留作后续深链需求 |
| 6 | IPC 契约形状 | 按域分组 `window.desktop.{app,library,recent,settings}` / 扁平方法 / 每模块一个全局 | **按域分组**（第 2 版 `app` 域增 `quit`） | 业界：Electron `contextBridge` 推荐单一暴露点 | 类型集中在 `DesktopApi`；#2 追加 `settings` 命名空间用法、#3/#4 追加模块均不改既有形状；`quit` 补齐沙箱渲染层唯一退出通道（审查 C3①） |
| 7 | 最近学习存储模型 | 单行表 `id=1` / 每课一行取最新 / JSON 文件 | **单行表 + 外键** | 项目：验收 2「最近学习指向最近实际学习的课程」语义即单指针；D12 | `CHECK (id = 1)` 物理保证单指针；`ON DELETE CASCADE` 保证不指向已删课程；事务保证失败不覆盖 |
| 8 | 数据目录命名 | `app.setName('HandByHand')` / productName 中文 / 便携模式 | **`app.setName('HandByHand')`** | 项目：electron-builder、better-sqlite3、日志路径对中文目录的编码风险 | 用户数据目录固定 ASCII `%APPDATA%\HandByHand`；窗口标题与安装包名仍为中文「手把手教学」 |
| 9 | 课程名称查找位置 | 渲染层过滤 / SQL `LIKE` / FTS5 | **渲染层过滤** | 项目：课程库规模百级 | 无 IPC 往返、即时；阈值约定 >2000 条迁 SQL（见风险 5） |
| 10 | AI 可用性来源 | #1 读 `settings.ai` 自行判断 / 功能可用性注册表 / 各页面自行判断 | **功能可用性注册表 `features.ai`（默认 false）** | 项目：架构约定「AI 不可用只影响需要它的入口」 | 解耦 #2 的 schema；S1 阶段 #2 未交付时默认禁用，与「未交付入口仅检查可辨识性」一致 |
| 11 | 入参校验库 | zod / 手写校验 / class-validator | **zod 3** | 业界：TypeScript 生态标准 schema 校验 | schema 与类型同源放 `src/shared/`，主进程校验与渲染层类型不漂移 |
| 12 | 模块归属与 ipcMain 入口 | 每 module 自行 `ipcMain.handle` / module 只导出纯 handler 表、`ipc.ts` 单入口注册 | **后者**（第 2 版） | 项目：`docs/code-quality.md` 副作用集中；审查 C1 要求「两种启动模式下注册行为可定义」 | module 不依赖 Electron 可直接单测；`ipc.ts` 是唯一决定"注册什么"的地方，降级模式（拒绝器）只在这一处实现 |
| 13 | 存储失败时的启动策略（D12 之外的 C1 核心） | ① 抛 `BootstrapError` 中止启动 / ② 失败仍创建窗口但跳过 IPC 注册 / ③ **永不抛出，`AppContext{db:null}` + 全频道注册（库依赖频道统一拒绝器）** | **③** | 业界：降级服务（Degraded Mode）与"契约完整、行为降级"是桌面应用存储故障的通用做法；Electron 文档：无 handler 的 `invoke` 以内部错误字符串拒绝，语义不可靠；项目：UX §5 要求 ErrorView 提供「打开目录」「退出」 | ① 让用户面对无声崩溃；② 使 `app.bootstrap()` 本身断链（审查 C1 描述的失败路径）；③ 保证 `DesktopApi` 两种模式下契约完整，渲染层拿到语义正确的 `STORAGE_ERROR` 与 `dataDir` |
| 14 | 跨 IPC 错误传递方式 | ① 主进程 `throw`，渲染层 `catch` / ② 主进程返回 `IpcResult<T>` 值，preload 解包后抛类型化 `IpcError` | **②** | Electron 文档：`handle` 抛出的错误跨 IPC 序列化后只保留 `message`，自定义 `code` 字段丢失 | ① 下 `e.code` 永远是 `undefined`，渲染层只能解析 message 文本（违反"按 code 分支"）；② code 完整、可单测、与降级拒绝器同形 |
| 15 | `AppInfo.dataDir` 取值 | `<userData>` 根 / `<userData>\data` | **`<userData>\data`** | 项目：UX 定稿稿内文案为 `%APPDATA%\HandByHand\data`；`app.db` 位于该目录 | ErrorView「打开目录」直接打开损坏文件所在处；另暴露 `userDataDir` 供需要根目录的调用方（审查 C3③） |
| 16 | 无学习记录时的「继续学习」（D12 执行） | (a) UX 回退：以最近导入课程填充并标「尚未开始」/ (b) **不渲染卡片，课程项显示「开始学习」** | **(b)**（Planner 裁定 D12） | 项目：desktop.md 验收 2、packages.md 验收 1、架构约定「#1 接收 #4 正式学习位置，试学不参与最近学习」 | (a) 会让"导入"隐式生成学习记录语义，与三处需求文本冲突；(b) 以 `resolveCoursePrimaryAction` 纯函数落地，`hasLearningRecord` 作 #4 接入点；UX 侧按 D12 修订 §3.5/§4/§5 与 `final.html` |
| 17 | 导入入口的 S1 形态 | URL 参数 `?import=1` 占位页 / **`ImportDialog` 组件壳（`status:'unavailable'`）** | **后者** | 项目：UX §3.2 以弹窗状态机定义导入流程；审查 X2 | 壳与 UX 目标态同形，#3 只需注入 `ImportBackend`，不改页面结构；去掉 URL 参数避免占位态被当作可分享状态 |
| 18 | 导航母版结构（承接 D11） | 由 UX 决定 / **按 D11 固定：左侧 248px 导航 + 右侧单列，导航项「首页 / 课程库 / 设置」+ 侧栏「本地存储状态」** | **后者** | 项目：账本 D10/D11 用户显式排版决策 | 用户已拍板布局，CTO 不再留给 UX 二次决定；导航项文案对齐需求「首页」，h1 对齐 UX `final.html`「本地工作台」 |

# 回退记录

| 回退自 | 回退到 | 原因 | 后续动作 | 受影响检查点复核结果 |
|--------|--------|------|----------|---------------------|
| ④ 风险推演（第 2 版，审查 C1） | ③ 关键要素 | 第 1 版 `bootstrapApp()` 契约在存储失败时"抛出"与"随 AppContext 返回"并存，且序列图错误分支跳过 IPC 注册，导致 ErrorView 恢复路径无法实施 | 补强为决策 13/14/15：`AppContext` 永不抛出、`IpcResult` 值传递、全频道注册与统一拒绝器；重写启动序列图错误分支 | ② 已复核：模块归属改为"纯 handler 表 + `ipc.ts` 单入口"（决策 12），受影响并同步更新；③ 已复核：变更地图新增 `vitest.config.ts` / `eslint.config.js` / `RecentAreaEmpty` / `ImportDialog` / `OpenCourseTransition` / `course-primary-action.ts` / `useLearningRecordLookup.ts`，计数 48 → 56 |

# 风险提示

| 风险 | 影响 | 应对 | 级别 |
|------|------|------|------|
| 1. `better-sqlite3` 原生模块随 Electron 大版本升级需重编译，错位则启动崩溃 | 升级后应用无法启动 | `package.json` 锁精确版本；postinstall `electron-builder install-app-deps`；升级 Electron 列为显式任务并重跑 Step 2 验证 | P2 |
| 2. `app.db` 损坏（用户手改 / 磁盘错误） | 启动进入降级模式，课程与记录不可用 | `integrity_check` 失败 → ErrorView 显示路径与「打开目录」「退出」，不静默重建；建议后续任务加每日自动备份到 `data/backup/` | P2 |
| 3. 中文 productName 进入 userData 路径 | 工具链编码问题 | `app.setName('HandByHand')` 固定 ASCII 目录；Step 2 验证项 | P2 |
| 4. 后续任务修改已应用的迁移文件 | 数据库不可逆损坏 | 迁移只追加版本号；设计审查与 DEV 评审列为必查项 | P2 |
| 5. 课程库超过 2000 条时渲染层过滤变慢 | 搜索卡顿 | 阈值约定：超过即迁 SQL `LIKE`，接口 `library.list()` 不变、增加 `library.search()` | P3 |
| 6. 占位页被误认为已交付功能 | S1 验收误判 | 占位页与 `ImportDialog` 显式标注「由 #N 交付」；验收只查可辨识性（架构约定） | P3 |
| 7. Hash 路由 URL 含 `#`，不利于深链 / 外部唤起 | 无（桌面单机，范围外） | 后续需深链时注册 `app://` 协议切 BrowserRouter | P3 |
| 8. 主进程与渲染层 zod schema 漂移 | 校验不一致 | schema 单点放 `src/shared/schemas.ts`，两侧同源引用；ESLint 对 `src/shared` 禁 Node/DOM 专有 import | P3 |
| 9. CSP `connect-src` 放开 `https:` 为 #7/#9 调用任意自配模型服务 | 攻击面略宽 | 渲染层无 Node 权限 + 请求实际由 #2 的主进程模块发出；#2 设计可收紧为仅主进程代理 | P3 |
| 10. 降级模式下用户尝试操作库依赖功能 | 用户困惑"为什么不能用" | ErrorView 整页替代 AppShell，仅提供「打开目录」「退出」；不存在可点的库操作入口；错误码白话表随 `IpcErrorCode` 维护 | P3 |
| 11. S1 `hasLearningRecord` 只识别单指针 | #4 接入前，只有最近一门课显示「继续学习」，其余均为「开始学习」 | 已知限制，作为 #4 接入点写入 `useLearningRecordLookup` 文件头注释与「与 UX 目标态的衔接」表；S1 验收只要求 D12 判定表成立 | P3 |
| 12. `RecentAreaEmpty` 空态 / 隐藏待 UX 定稿 | 两稿文案暂不一致 | 判定逻辑与展示分离：UX 择空态时只填该组件文案，不改 `HomePage`；D12 已明确由 UX 同步定稿与交接 | P3 |
| 13. 降级拒绝器与真实 handler 的频道集合漂移 | 某频道在一种模式下漏注册 → `UNKNOWN_ERROR` | `channels.ts` 单点定义 `DB_CHANNELS`；Step 3 验证项 V10 要求 13 个方法逐一核对；新增频道必须同时进 `DB_CHANNELS` 与对应 `xxxHandlers` | P2 |
