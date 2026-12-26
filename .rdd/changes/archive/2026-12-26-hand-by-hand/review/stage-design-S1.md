# 阶段设计 S1 · 首次启动与本地课程入口
仅供 PM 与独立审查使用，含 QA 设计。修订原文后重新汇编。

里程碑 无账号和 AI 也可用的 Windows 工作台
验收场景 新安装打开空库与设置；用已有本地课程记录重启，核对课程与最近学习入口。
验收判据 requirements/overview.md#整体验收判据
| # | 用户可感知完整场景 | 可检验形态 | 覆盖子需求 |
|---|---|---|---|
| 1 | 首次安装到独立项目 | Windows 无登录进入示范课 → 第 0 节选择平台环境，按需配置模型 → 分节检查并完成 → 离开课程仍可打开、运行最终项目 | #1、#2、#4、#5、#6、#10 |
| 2 | 用自己的工具学习 | 自建环境缺条件时看到缺项 → 修正后用相同合格与不合格成果分别在两类环境检查 → 必过项、解锁和建议的阻塞性一致 | #4、#5、#6、#10 |
| 3 | 按目标生成课程 | 设置模型 → 输入目标/基础/成果 → 修改大纲后确认 → 生成完整课程 → 编辑保存 → 进入首个任务；服务中断保留有效内容 | #1、#2、#3、#4、#8、#9 |
| 4 | 两台电脑分享 | 作者编写多章课程并试学 → 正式进度未变 → 导出 → 第二台机器预览、导入并完成任务；无作者凭证和进度，拒绝权限不触发操作 | #1、#3、#4、#5、#6、#8 |
| 5 | 从失败恢复学习 | 故意漏做必需步骤 → 检查指出缺项 → 导师分级提示 → 修正复查并解锁 → 重启接续；关闭 AI 后仍可阅读、编辑、完成非 AI 任务 | #1、#2、#4、#6、#7、#8 |
- 场景1：无登录启动
- 场景5：重启后本地记录保留

### 架构约定 · .rdd/goal-trees/deliver-2026-12-26-hand-by-hand/report/architecture-conventions.md
# 手把手教学 V1.0｜跨任务交付约定

以需求总览 R01–R26 和五条场景为边界。一个 Windows 本地工作区，不强制登录。具体技术及环境形态由 CTO 设计。每份设计列出提供方、消费方、失败反馈、用户数据边界和与已交付模块的衔接。涉及共享页面或行为变更，在阶段审查明确修改责任及回归顺序。

|状态归属|交付契约及联调责任|
|---|---|
|#1 课程库及最近入口|接收 #3 成功入库、#4 正式学习位置；#1 联调列表与继续入口，试学不参与最近学习。|
|#2 个人模型服务|#7/#9 分别联调服务失效及恢复；#10 明确课程项目所需配置，不能默认获取平台密钥。|
|#3 课程交换及完整性|#8 编辑和 #9 生成均遵循同一完整性要求，草稿不等于成品。#3 联调跨机导入与敏感信息排除。|
|#4 正式进度|#6 给出判定，#4 联调目录解锁及恢复；#8 单独负责试学会话，不修改正式进度。|
|#5 环境与授权|#6 联调两条环境路径；无法执行检查与成果未达标分开反馈。拒绝授权不得访问，重置不触及自建环境。|
|#6 判定及推进条件|作者通过 #8 定义，#6 联调达标、缺项和建议，#7 解释但不改判定。|
|#7 导师|#7 联调当前任务和授权内容，切课后不得混用上下文，默认启发。|
|#8 课程草稿|#8 联调创建、保存、试学、导出；修改课程后，不把旧试学结果当作新版本验证。|
|#9 生成中内容|#9 联调大纲确认、中断保留和移交编辑。|
|#10 示范课程|#10 联调第 0 节到最终项目，记录实际运行证据；不为范例增加平台专属通关规则。|

视觉与交互：桌面端沿用同一导航、任务名称、状态语义和返回行为；错误写明缺项与下一步，不用颜色或评分单独表达结果。工作台、学习、创作三个整页分别由 #1、#4、#8 负责；嵌入能力由对应任务交付并与宿主联调。尚未交付的入口在早期验收仅检查可辨识性，不宣称后续路径已完成。QA 在设计期独立按需求编写用例，阶段验收与最终真实跨机、双环境验收分开记录。

## 任务与需求依赖
- #1 桌面应用与本地工作台 · requirements/desktop.md · 前置任务 []
  需求版本 F8D3B253F80EFF7AFBCCC3F5FA857439C9D2B95FD58572D2763AA912462D89D3
原计划批次 1

## 全局变更地图
共 56 个文件，跨任务重叠 0 个。

| 文件 | 提示 | 任务、操作、说明与来源 |
| --- | --- | --- |
| .gitignore |  | #1 [新增] node_modules、dist、release、.rdd/goal-trees 运行态文件 (design/desktop-cto.md) |
| apps/desktop/electron.vite.config.ts |  | #1 [新增] main / preload / renderer 三段 Vite 配置，`@shared` 别名指向 `src/shared` (design/desktop-cto.md) |
| apps/desktop/electron-builder.yml |  | #1 [新增] Windows x64 NSIS：appId `com.handbyhand.desktop`、productName `手把手教学`、`asarUnpack: **/*.node`、非 oneClick (design/desktop-cto.md) |
| apps/desktop/eslint.config.js |  | #1 [新增] flat config：typescript-eslint + react-hooks + react-refresh，`src/shared` 禁止 import Node/DOM 专有模块 (design/desktop-cto.md) |
| apps/desktop/package.json |  | #1 [新增] Electron 应用包：依赖清单（含 vitest / jsdom / Testing Library / eslint 系列）与 postinstall `electron-builder install-app-deps` (design/desktop-cto.md) |
| apps/desktop/src/main/bootstrap.ts |  | #1 [新增] `bootstrapApp(userData)`：**永不抛出**；解析 `dataDir = userData\data`、创建子目录、打开数据库并迁移；失败时返回 `AppContext{db:null, bootstrapError}`，成功返回 `{db, bootstrapError:null}` (design/desktop-cto.md) |
| apps/desktop/src/main/database.test.ts |  | #1 [新增] 验证意图：迁移幂等、`user_version` 递增、损坏文件返回 `STORAGE_ERROR` (design/desktop-cto.md) |
| apps/desktop/src/main/database.ts |  | #1 [新增] `openDatabase()`：WAL、foreign_keys、integrity_check；`migrate()`：按 `PRAGMA user_version` 顺序应用只追加的迁移数组 (design/desktop-cto.md) |
| apps/desktop/src/main/index.ts |  | #1 [新增] 应用入口：单实例锁、`app.setName('HandByHand')`、`bootstrapApp()` 后**无论成败都** `registerIpcHandlers(ctx)` 并创建窗口（show:false → ready-to-show）、生产注入 CSP、before-quit `ctx.db?.close()` (design/desktop-cto.md) |
| apps/desktop/src/main/ipc.ts |  | #1 [新增] **唯一接触 `ipcMain` 的文件**：`registerIpcHandlers(ctx)` 在两种模式下注册全部频道——`app.*` 永远真实；`db` 存在时绑定各 Repository，`db` 为 null 时对 `library.* / recent.* / settings.*` 注册统一拒绝器（`STORAGE_ERROR`）；统一 `IpcResult` 包装 (design/desktop-cto.md) |
| apps/desktop/src/main/migrations/v1.ts |  | #1 [新增] 迁移 v1：`library`、`recent_learning`、`settings` 三表（DDL 见技术方案） (design/desktop-cto.md) |
| apps/desktop/src/main/modules/app.ts |  | #1 [新增] `appHandlers(ctx)`：`app.bootstrap`（db 为 null 时直接返回 error payload）、`app.getInfo`、`app.openDataDir`、`app.quit`——四者均不依赖 DB (design/desktop-cto.md) |
| apps/desktop/src/main/modules/library.test.ts |  | #1 [新增] 验证意图：register 成功 / 重复拒绝 / 空标题拒绝、remove 后 recent 级联清空 (design/desktop-cto.md) |
| apps/desktop/src/main/modules/library.ts |  | #1 [新增] `createLibraryRepository(db)`（list / get / register / remove）+ `libraryHandlers(repo)` 纯 handler 表；`importedAt` 由主进程生成 (design/desktop-cto.md) |
| apps/desktop/src/main/modules/recent.test.ts |  | #1 [新增] 验证意图：record 覆盖为单指针、未知课程拒绝且旧记录不变、非法时间拒绝 (design/desktop-cto.md) |
| apps/desktop/src/main/modules/recent.ts |  | #1 [新增] `createRecentRepository(db)`（get / record / clear）+ `recentHandlers(repo)`；record 前校验课程在库 (design/desktop-cto.md) |
| apps/desktop/src/main/modules/settings.ts |  | #1 [新增] `createSettingsRepository(db)`（按命名空间 get / set JSON）+ `settingsHandlers(repo)` (design/desktop-cto.md) |
| apps/desktop/src/preload/index.ts |  | #1 [新增] `contextBridge.exposeInMainWorld('desktop', api)`：逐方法 `invoke` 后解包 `IpcResult`，`ok:false` 时抛 `IpcError(code, message)` 实例（不依赖 Electron 的错误序列化） (design/desktop-cto.md) |
| apps/desktop/src/renderer/index.html |  | #1 [新增] 入口 HTML：根节点 `<div id="root">`，CSP 由主进程注入（dev 跳过） (design/desktop-cto.md) |
| apps/desktop/src/renderer/src/App.tsx |  | #1 [新增] `createHashRouter()`、`BootstrapGate`（loading / error 分支）、路由表、未知路径重定向到 `/` (design/desktop-cto.md) |
| apps/desktop/src/renderer/src/components/CourseListItem.tsx |  | #1 [新增] 课程行：标题、摘要、章节数、主操作按钮（`primaryAction.label` / `.path`） (design/desktop-cto.md) |
| apps/desktop/src/renderer/src/components/EmptyLibrary.tsx |  | #1 [新增] 空状态三入口（文案按 UX §4）：导入课程包（`onImport`）/ 新建课程（→ `/author/new`）/ AI 生成（按 `features.ai` 禁用并说明原因） (design/desktop-cto.md) |
| apps/desktop/src/renderer/src/components/ErrorView.tsx |  | #1 [新增] 错误视图：`error.code` 白话说明 + `appInfo.dataDir` 路径 + 「打开目录」（`app.openDataDir`）/「退出」（`app.quit`） (design/desktop-cto.md) |
| apps/desktop/src/renderer/src/components/ImportDialog.tsx |  | #1 [新增] 导入弹窗壳（UX §3.2 状态机宿主）：S1 `status:'unavailable'` 显示「导入功能由 #3 交付」+ 关闭；`ImportBackend` 注入点留给 #3 (design/desktop-cto.md) |
| apps/desktop/src/renderer/src/components/OpenCourseTransition.tsx |  | #1 [新增] 打开过渡壳（UX `#opening`）：三步回调注入，S1 立即完成且无假进度文案；#4 接入真实加载 (design/desktop-cto.md) |
| apps/desktop/src/renderer/src/components/PagePlaceholder.tsx |  | #1 [新增] 通用占位：标题、说明、返回目标 (design/desktop-cto.md) |
| apps/desktop/src/renderer/src/components/RecentAreaEmpty.tsx |  | #1 [新增] D12 槽位：`recent === null` 时替代卡片；默认渲染 `null`（隐藏），UX 定稿择「空态」时填文案 (design/desktop-cto.md) |
| apps/desktop/src/renderer/src/components/RecentLearningCard.tsx |  | #1 [新增] 最近学习卡：仅 `recent !== null` 且课程在库时渲染；课程名由 library 关联；点击进 `studyPath(courseId, taskId?)` (design/desktop-cto.md) |
| apps/desktop/src/renderer/src/env.d.ts |  | #1 [新增] `interface Window { desktop: DesktopApi }` 声明 (design/desktop-cto.md) |
| apps/desktop/src/renderer/src/hooks/useBootstrap.ts |  | #1 [新增] 启动时调用 `app.bootstrap()`，暴露 `status / library / recent / appInfo / error / refresh()` (design/desktop-cto.md) |
| apps/desktop/src/renderer/src/hooks/useFeatureAvailability.ts |  | #1 [新增] 功能可用性注册表：`features.ai` 默认 `false`，由 #2 后续置位；#1 只读 (design/desktop-cto.md) |
| apps/desktop/src/renderer/src/hooks/useLearningRecordLookup.ts |  | #1 [新增] 返回 `hasLearningRecord(courseId)`：S1 实现为 `recent?.courseId === courseId`；#4 交付后替换为进度表查询（扩展点） (design/desktop-cto.md) |
| apps/desktop/src/renderer/src/lib/course-primary-action.test.ts |  | #1 [新增] 验证意图：D12 四行判定表逐行成立（start / continue / 陈旧 recent 视同 null） (design/desktop-cto.md) |
| apps/desktop/src/renderer/src/lib/course-primary-action.ts |  | #1 [新增] 纯函数 `resolveCoursePrimaryAction(courseId, recent, hasLearningRecord)` → `{kind:'start'&#124;'continue', label, path}`（D12 判定） (design/desktop-cto.md) |
| apps/desktop/src/renderer/src/lib/desktop.ts |  | #1 [新增] `getDesktopApi()`：`window.desktop` 缺失时抛错，避免在浏览器里静默空转 (design/desktop-cto.md) |
| apps/desktop/src/renderer/src/main.tsx |  | #1 [新增] 挂载 React 到根节点，引入 `global.css` (design/desktop-cto.md) |
| apps/desktop/src/renderer/src/pages/author/AuthorPage.tsx |  | #1 [新增] 创作页占位（#8 接管）：`/author/new` 可辨识，返回首页 (design/desktop-cto.md) |
| apps/desktop/src/renderer/src/pages/HomePage.test.tsx |  | #1 [新增] 验证意图：空库 / 库非空无记录（无继续卡、全部「开始学习」）/ 有记录（卡片 + 继续）三态渲染 (design/desktop-cto.md) |
| apps/desktop/src/renderer/src/pages/HomePage.tsx |  | #1 [新增] 首页（h1「本地工作台」）：按 D12 判定表渲染课程概览 / `EmptyLibrary`、`RecentLearningCard` / `RecentAreaEmpty` (design/desktop-cto.md) |
| apps/desktop/src/renderer/src/pages/LibraryPage.tsx |  | #1 [新增] 课程库：完整列表（课程项带 `primaryAction`）、名称即时过滤、空状态；「导入课程包」按钮打开 `ImportDialog`（不再用 URL 参数） (design/desktop-cto.md) |
| apps/desktop/src/renderer/src/pages/SettingsPage.tsx |  | #1 [新增] 设置：S1 交付「本地数据」（`appInfo.dataDir` + 打开目录）与「关于」（版本）两段 + `sections` 预留槽 (design/desktop-cto.md) |
| apps/desktop/src/renderer/src/pages/study/StudyPage.tsx |  | #1 [新增] 学习页占位（#4 接管）：校验 `courseId` 在库、显示课程标题与「学习工作台由 #4 交付」、返回首页；课程缺失显示未找到 (design/desktop-cto.md) |
| apps/desktop/src/renderer/src/routes.ts |  | #1 [新增] 路由常量与构造器：`homePath / libraryPath / settingsPath / studyPath(courseId, taskId?) / authorNewPath / authorPath(draftId)` (design/desktop-cto.md) |
| apps/desktop/src/renderer/src/shell/AppShell.tsx |  | #1 [新增] 导航母版（D11）：左侧固定导航 248px（<900px 折叠顶部横行）+ 右侧单列 `<Outlet/>`；`navItems` = 首页 / 课程库 / 设置；侧栏底部「本地存储状态」读 `appInfo`；视觉 token 由 UX `final.html` 提供 (design/desktop-cto.md) |
| apps/desktop/src/renderer/src/styles/global.css |  | #1 [新增] 最小 reset 与 UX token 变量（颜色 / 圆角 / 间距 / 字体）落为 CSS 变量 (design/desktop-cto.md) |
| apps/desktop/src/shared/api.ts |  | #1 [新增] `DesktopApi` 接口：`window.desktop` 的形状，按域分组 `app（含 quit）/ library / recent / settings` (design/desktop-cto.md) |
| apps/desktop/src/shared/channels.ts |  | #1 [新增] IPC 频道名常量（`APP_CHANNELS` / `DB_CHANNELS` 两组），禁止裸字符串 (design/desktop-cto.md) |
| apps/desktop/src/shared/errors.ts |  | #1 [新增] `IpcErrorCode`（含兜底 `UNKNOWN_ERROR`）、`IpcError`、跨 IPC 传输用 `IpcResult<T>`、`toIpcError()` 归一规则 (design/desktop-cto.md) |
| apps/desktop/src/shared/schemas.ts |  | #1 [新增] zod schema 与推导类型：`LibraryEntry`、`RecentLearning`、`AppInfo`、`BootstrapPayload`、各 IPC 入参；主进程校验与渲染层类型同源 (design/desktop-cto.md) |
| apps/desktop/tsconfig.json |  | #1 [新增] 根引用：references 到 node 与 web 两份子配置 (design/desktop-cto.md) |
| apps/desktop/tsconfig.node.json |  | #1 [新增] main + preload：Node 类型，commonjs 输出 (design/desktop-cto.md) |
| apps/desktop/tsconfig.web.json |  | #1 [新增] renderer：DOM 类型，ESNext 输出，`jsx: react-jsx` (design/desktop-cto.md) |
| apps/desktop/vitest.config.ts |  | #1 [新增] 两个 project：`main`（node 环境，跑 src/main 与 src/shared）与 `renderer`（jsdom + Testing Library，跑 src/renderer） (design/desktop-cto.md) |
| package.json |  | #1 [新增] 工作区根：pnpm 脚本（dev / build / typecheck / test→vitest / lint→eslint）、engines、packageManager (design/desktop-cto.md) |
| pnpm-workspace.yaml |  | #1 [新增] 声明 `apps/*` (design/desktop-cto.md) |
| tsconfig.base.json |  | #1 [新增] 严格 TypeScript 基线：strict、noUncheckedIndexedAccess、moduleResolution bundler (design/desktop-cto.md) |

## UX 集成与交接（跨模块审查上下文）
- design/ux-plan.json · E4B4D951E462B4A52DF50D85E4537B4C5E030BA5A1DB57F6A00720768B94759A
- design/mockups/final-index.json · BC5979E2421FA757AC36B707FBF61DE09B1B41594AABBCDA2E003C03C80902DC
- design/mockups/final.html · 323394065831CE04A890E80346C383450B8D4D77698602BD131245A45D48A7BE
- design/base_merge_receipt.json · 33FD0AE10918A2FD24CE1A5D0B22F6523F0174AF378ED99AFA9CB8E991D20C8D

### design/dev-handoff.md
# DEV 开发边界 · P2

交互入口见 [final.html](mockups/final.html)。任务编号对应本归档 task.json，其他模块由各自任务负责。

## #1 桌面应用与本地工作台

### home/default

- 负责 桌面应用外壳、全局导航、首页、课程库、设置、导入流程与最近学习入口的整页母版
- 不含 课程详情、创作正文、学习页正文、课程包处理、环境与判定规则
- 依赖 无
- 验收 空库可见导入与创建入口；拒绝授权时导入不执行并说明原因；导入成功后课程进入课程库并显示开始学习，不生成最近学习记录；无真实学习记录时不渲染最近学习卡片，有记录时才指向最近实际学习的课程与任务

- 可改 本模块整体
- 只读复用 无
- 状态 empty、denied、imported、created、opening
- 交互 import、deny、create、open

- empty · 场景1：新安装无账号进入本地工作台，空库明确给出导入与创建入口，且不出现最近学习卡片 → `#empty`
- permission · 场景4：外部课程请求权限，拒绝后不执行任何操作并说明原因 → `#denied`
- recent · 场景1：导入课程后进入课程库并显示开始学习，无学习记录时不出现最近学习卡片；从课程卡开始学习进入打开过渡 → `#opening`
- create · 场景4：空库新建课程，课程进入课程库且不生成最近学习记录 → `#draft-card`


## QA 测试设计（仅供审查）
来源 tests/cases.json。未标注任务的条目为归档级上下文。
- .rdd/tests/desktop-workbench/cases.json · {"feature":"desktop-workbench","id":"TC-001","op":"added","title":"全新安装无账号启动直接进入首页","acceptance":"AC-1.1","priority":"P0"}
{"title":"全新安装无账号启动直接进入首页","acceptance":"AC-1.1","steps":["以全新本机 profile 启动应用","观察启动后出现的界面与拦截项","进入首页并读取首页标题"],"expected":"不出现登录或注册界面，直接进入首页且首页有可辨识标题"}
- .rdd/tests/desktop-workbench/cases.json · {"feature":"desktop-workbench","id":"TC-002","op":"added","title":"首页课程库设置三处可辨识且返回行为一致","acceptance":"AC-1.1","priority":"P1"}
{"title":"首页课程库设置三处可辨识且返回行为一致","acceptance":"AC-1.1","steps":["启动应用，确认导航中可辨认首页、课程库、设置三处入口","依次进入三处，再逐级返回","确认返回后仍停留在同一工作区，不回到登录或欢迎拦截页"],"expected":"三处入口文案可辨识，进出与返回行为一致，返回后不出现登录拦截"}
- .rdd/tests/desktop-workbench/cases.json · {"feature":"desktop-workbench","id":"TC-003","op":"added","title":"空课程库同时给出导入与创建入口","acceptance":"AC-1.1","priority":"P0"}
{"title":"空课程库同时给出导入与创建入口","acceptance":"AC-1.1","steps":["启动应用并进入课程库","读取空状态下的可用入口"],"expected":"课程列表为空，空状态同时提供「导入」与「创建」两个可用入口"}
- .rdd/tests/desktop-workbench/cases.json · {"feature":"desktop-workbench","id":"TC-004","op":"added","title":"无记录时首页不虚构课程与进度","acceptance":"AC-1.1","priority":"P1"}
{"title":"无记录时首页不虚构课程与进度","acceptance":"AC-1.1","steps":["启动应用并读取课程库","读取最近学习","读取首页条目"],"expected":"课程库为空，最近学习为空，首页不出现最近学习或进度类条目"}
- .rdd/tests/desktop-workbench/cases.json · {"feature":"desktop-workbench","id":"TC-005","op":"added","title":"未配置 AI 服务时三处仍可达且不阻塞无关入口","acceptance":"AC-1.1","priority":"P1"}
{"title":"未配置 AI 服务时三处仍可达且不阻塞无关入口","acceptance":"AC-1.1","steps":["读取 AI 服务配置状态","依次进入首页、课程库、设置"],"expected":"AI 未配置时三处均可到达，AI 入口标记为未配置但不阻塞其他入口"}
- .rdd/tests/desktop-workbench/cases.json · {"feature":"desktop-workbench","id":"TC-006","op":"added","title":"断网状态下启动与三处导航不受影响","acceptance":"AC-1.1","priority":"P1"}
{"title":"断网状态下启动与三处导航不受影响","acceptance":"AC-1.1","steps":["在断网状态启动应用","依次进入首页、课程库、设置","读取空课程库"],"expected":"断网时三处仍可到达，空课程库返回空列表而不是网络错误"}
- .rdd/tests/desktop-workbench/cases.json · {"feature":"desktop-workbench","id":"TC-007","op":"added","title":"设置页 AI 接入提示不要求云账号或登录","acceptance":"AC-1.1","priority":"P2"}
{"title":"设置页 AI 接入提示不要求云账号或登录","acceptance":"AC-1.1","steps":["进入设置页","逐条阅读 AI 服务接入说明与必填项"],"expected":"接入说明只涉及用户自配的服务地址、密钥与模型名称，不要求平台账号或登录"}
- .rdd/tests/desktop-workbench/cases.json · {"feature":"desktop-workbench","id":"TC-010","op":"added","title":"课程入库后按名称在课程库列出并可打开","acceptance":"AC-1.2","priority":"P0"}
{"title":"课程入库后按名称在课程库列出并可打开","acceptance":"AC-1.2","steps":["使一门课程入库","读取课程库列表","按课程名称打开该课程"],"expected":"课程按原名称在课程库出现一次，按名称打开命中该课程"}
- .rdd/tests/desktop-workbench/cases.json · {"feature":"desktop-workbench","id":"TC-011","op":"added","title":"打开课程进入该课程自己的学习位置","acceptance":"AC-1.2","priority":"P0"}
{"title":"打开课程进入该课程自己的学习位置","acceptance":"AC-1.2","steps":["在课程 A 学习任务 A-T2","在课程 B 学习任务 B-T1","回到课程库按名称打开课程 A"],"expected":"打开课程 A 进入课程 A 的位置并回到任务 A-T2"}
- .rdd/tests/desktop-workbench/cases.json · {"feature":"desktop-workbench","id":"TC-012","op":"added","title":"两门课程分别学习后最近学习指向最后实际学习的一门","acceptance":"AC-1.2","priority":"P0"}
{"title":"两门课程分别学习后最近学习指向最后实际学习的一门","acceptance":"AC-1.2","steps":["在课程 A 学习任务 A-T1","在课程 B 学习任务 B-T2","读取首页最近学习"],"expected":"最近学习指向课程 B 的任务 B-T2"}
- .rdd/tests/desktop-workbench/cases.json · {"feature":"desktop-workbench","id":"TC-013","op":"added","title":"最近学习不混用另一门课程的进度","acceptance":"AC-1.2","priority":"P0"}
{"title":"最近学习不混用另一门课程的进度","acceptance":"AC-1.2","steps":["在课程 A 学习任务 A-T1","在课程 B 学习任务 B-T1","读取最近学习后按名称打开课程 A 并检查位置"],"expected":"最近学习指向课程 B，课程 A 的位置仍为 A-T1，不出现课程 B 的任务"}
- .rdd/tests/desktop-workbench/cases.json · {"feature":"desktop-workbench","id":"TC-014","op":"added","title":"多次来回切换后最近学习等于最后一次实际学习","acceptance":"AC-1.2","priority":"P1"}
{"title":"多次来回切换后最近学习等于最后一次实际学习","acceptance":"AC-1.2","steps":["按 A-T1、B-T1、A-T2、B-T2、A-T1 顺序依次学习","每次学习后读取最近学习"],"expected":"每次最近学习都等于该次实际学习的课程与任务，不残留上一次指向"}
- .rdd/tests/desktop-workbench/cases.json · {"feature":"desktop-workbench","id":"TC-015","op":"added","title":"课程名称含中文空格标点时原样显示并可按名称定位","acceptance":"AC-1.2","priority":"P1"}
{"title":"课程名称含中文空格标点时原样显示并可按名称定位","acceptance":"AC-1.2","steps":["以名称「Rust 入门 · 第 2 版（Beta）」使课程入库","读取课程库显示名称","按该名称打开课程"],"expected":"名称原样显示且可按完整名称定位到该课程"}
- .rdd/tests/desktop-workbench/cases.json · {"feature":"desktop-workbench","id":"TC-016","op":"added","title":"相似名称课程按完整名称精确打开","acceptance":"AC-1.2","priority":"P2"}
{"title":"相似名称课程按完整名称精确打开","acceptance":"AC-1.2","steps":["分别入库两门相似名称课程","按「Rust 入门」打开","按「Rust 入门 2」打开"],"expected":"两次打开分别命中各自的课程，不因前缀相同而误开"}
- .rdd/tests/desktop-workbench/cases.json · {"feature":"desktop-workbench","id":"TC-017","op":"added","title":"作者试学不改变最近学习指向","acceptance":"AC-1.2","priority":"P1"}
{"title":"作者试学不改变最近学习指向","acceptance":"AC-1.2","steps":["在课程 A 学习任务 A-T1","对课程 B 发起作者试学并进入任务 B-T1","读取最近学习"],"expected":"最近学习仍指向课程 A 的任务 A-T1，试学不参与最近学习"}
- .rdd/tests/desktop-workbench/cases.json · {"feature":"desktop-workbench","id":"TC-018","op":"added","title":"最近学习指向的课程被移除后不虚构记录","acceptance":"AC-1.2","priority":"P2"}
{"title":"最近学习指向的课程被移除后不虚构记录","acceptance":"AC-1.2","steps":["在课程 A 学习任务 A-T1","从本机移除课程 A","读取课程库与最近学习"],"expected":"课程 A 不再出现在课程库，其余课程不受影响，最近学习不再指向课程 A"}
- .rdd/tests/desktop-workbench/cases.json · {"feature":"desktop-workbench","id":"TC-020","op":"added","title":"重启后已导入课程仍在课程库并可打开","acceptance":"AC-1.3","priority":"P0"}
{"title":"重启后已导入课程仍在课程库并可打开","acceptance":"AC-1.3","steps":["使一门课程入库","正常关闭应用并重新打开","读取课程库并按名称打开该课程"],"expected":"课程仍在课程库中且可打开"}
- .rdd/tests/desktop-workbench/cases.json · {"feature":"desktop-workbench","id":"TC-021","op":"added","title":"重启后继续学习返回重启前的任务","acceptance":"AC-1.3","priority":"P0"}
{"title":"重启后继续学习返回重启前的任务","acceptance":"AC-1.3","steps":["在任务 T2 学习","正常关闭应用并重新打开","读取最近学习并继续学习"],"expected":"最近学习仍指向该课程任务 T2，继续学习回到 T2"}
- .rdd/tests/desktop-workbench/cases.json · {"feature":"desktop-workbench","id":"TC-022","op":"added","title":"重启后不跳转到其他课程也不回退到起点","acceptance":"AC-1.3","priority":"P0"}
{"title":"重启后不跳转到其他课程也不回退到起点","acceptance":"AC-1.3","steps":["分别在课程 A、B 学习不同任务","正常关闭应用并重新打开","打开课程 A 并读取最近学习"],"expected":"课程 A 仍停在 A-T2 不回退起点，最近学习仍指向课程 B 的 B-T1"}
- .rdd/tests/desktop-workbench/cases.json · {"feature":"desktop-workbench","id":"TC-023","op":"added","title":"异常终止后重新打开课程可用且进度不损坏","acceptance":"AC-1.3","priority":"P1"}
{"title":"异常终止后重新打开课程可用且进度不损坏","acceptance":"AC-1.3","steps":["在任务 T2 学习","强制结束应用进程后重新打开","读取课程库、最近学习并打开课程"],"expected":"课程仍可用不损坏，最近学习仍指向该课程已保存过的任务"}
- .rdd/tests/desktop-workbench/cases.json · {"feature":"desktop-workbench","id":"TC-024","op":"added","title":"重启后未配置 AI 且断网仍可打开课程阅读","acceptance":"AC-1.3","priority":"P1"}
{"title":"重启后未配置 AI 且断网仍可打开课程阅读","acceptance":"AC-1.3","steps":["在断网且未配置 AI 时使课程入库","关闭并重新打开应用","打开课程并读取任务位置"],"expected":"仍可打开课程阅读并给出可继续的任务位置"}
- .rdd/tests/desktop-workbench/cases.json · {"feature":"desktop-workbench","id":"TC-025","op":"added","title":"连续多次重启后最近学习指向保持稳定","acceptance":"AC-1.3","priority":"P2"}
{"title":"连续多次重启后最近学习指向保持稳定","acceptance":"AC-1.3","steps":["在任务 T1 学习","连续三次关闭并重新打开应用，每次读取最近学习"],"expected":"每次重启后最近学习都仍指向该课程任务 T1"}

## 任务 #1 · CTO · design/desktop-cto.md

---
requirement_id: 1
priority: 高
role: cto
status: active
acceptance_ref: requirements/desktop.md（对齐验收标准 1/2/3）
---

# 桌面应用与本地工作台 — 架构与实施设计

> 第 2 版（返工修订）。第 1 版经 [设计审查·S1] 判 fail：C1 存储失败分支断链（blocking）、X1 继续学习回退规则互斥（blocking，已由 **D12** 裁定维持本设计口径）、C2/C3/C4/X2/X3 advisory。本版逐条修订，对应关系见文末「返工修订记录」。

## 需求概述

本设计为「手把手教学 V1.0」建立 Windows 桌面壳与本地数据层，交付需求 #1 的行为：**不登录、不配置 AI 也能启动到首页、课程库与设置；课程入库后可按名称找到并打开；最近学习指向最近一次实际学习的课程；关闭重开后本机课程与记录仍可用，继续学习回到对应任务**（验收 1/2/3）。边界：无记录时不虚构进度；AI 不可用只禁用依赖它的入口，阅读与手动创作仍可达（R26）。

**最近学习口径（生效裁定 D12）**：最近学习与「继续学习」**只反映 #4 写入的真实正式学习记录**；导入课程、试学、创建草稿均不得生成或改写该记录。课程库非空但无学习记录时不渲染「继续学习」卡片，课程项显示「开始学习」；已有记录时继续入口指向最近实际学习的课程与任务。

本任务是整棵交付树的根节点，除 #1 自身行为外，还为 #2–#10 预留壳层能力：导航母版、路由契约、IPC（主进程与界面之间的调用通道）契约、SQLite 迁移框架、数据目录边界。

**不在本设计范围**：课程包格式与导入/导出（#3）、任务位置与正式进度的写入语义（#4）、AI 服务配置项的字段与凭证保护（#2）、学习页与创作页的实际内容（#4/#8，本设计只交付可辨识占位与过渡壳）、跨设备同步、macOS/Linux。

## 现状与影响

**已核实事实**

- 全新仓库，无业务代码、无 git 初始化。项目根仅含 `.rdd/`、`.agents/`、`.claude/`、`.opencode/`、`.zcode/`、`docs/code-quality.md`、`opencode.json`。本设计所有文件均为新增，无历史行为需保留。
- [docs/code-quality.md](D:\YaphetHayate\projects\handByHand\docs\code-quality.md) 已约束代码风格：函数 ≤50 行、嵌套 ≤5 层、`camelCase`/`PascalCase` 命名、副作用与纯逻辑分离、禁止 `Manager/Handler/Utils` 类万能命名。本设计的文件与符号命名遵循该规范。
- 架构约定（[architecture-conventions.md](D:\YaphetHayate\projects\handByHand\.rdd\goal-trees\deliver-2026-12-26-hand-by-hand\report\architecture-conventions.md)）规定：#1 拥有「课程库及最近入口」状态，接收 #3 成功入库、#4 正式学习位置，试学不参与最近学习；工作台整页由 #1 负责；未交付入口在早期验收仅检查可辨识性。
- 生效裁定（归档 `decisions.jsonl`）：**D10/D11**（用户）排版决策——左侧固定导航 248px（<900px 折叠为顶部横行）+ 右侧单列内容区，导航项「首页 / 课程库 / 设置 / 本地存储状态」；**D12**（planner）最近学习规则见上。
- UX 定稿附件 [desktop-ux.md](D:\YaphetHayate\projects\handByHand\.rdd\changes\archive\2026-12-26-hand-by-hand\design\desktop-ux.md) §1「跨任务入口约定」表定义 5 个入口：继续/开始学习（→#4，#1 联调，`studyPath(courseId, taskId?)`，课程缺失留在首页提示）、查看全部课程（#1 页内）、新建课程（→#8，#1 联调，草稿 ID 必填）、导入课程包（→#3，#3 联调）、AI 生成入口禁用态（→#2，#1 联调）。`design/ux-plan.json` 已收窄为 `links: []`，本设计以该表为衔接依据。UX 稿内数据目录文案为 `%APPDATA%\HandByHand\data`，本设计 `AppInfo.dataDir` 与之对齐。
- UX 稿把「导入权限弹窗」「打开过渡 `#opening`」「草稿卡 `#draft-card`」「主题 / 占用空间」标为目标态；S1 交付深度与归属见「与 UX 目标态的衔接」。
- 决策账本 D9：用户要求自动推进但保留设计审查与重大决策签字。本设计唯一真实分叉（桌面壳框架）已由用户于 2026-12-26 拍板为 Electron。

**假设（DEV 实施前核实）**

- 目标用户机器为 Windows 10 22H2+ / Windows 11 x64；不要求 Windows 7/8。
- 开发机已安装 Node.js 22 LTS 与 pnpm 9+；`electron-builder` 能下载预编译 Electron 与 `better-sqlite3` 的 prebuild（失败时回退到本地编译，需 Visual Studio Build Tools）。

## 变更地图

pnpm workspace 单包起步：根为工作区，`apps/desktop` 为 Electron 应用；后续任务可按需增加 `packages/*`，本设计不预建。

- `package.json` [新增] 工作区根：pnpm 脚本（dev / build / typecheck / test→vitest / lint→eslint）、engines、packageManager
- `pnpm-workspace.yaml` [新增] 声明 `apps/*`
- `tsconfig.base.json` [新增] 严格 TypeScript 基线：strict、noUncheckedIndexedAccess、moduleResolution bundler
- `.gitignore` [新增] node_modules、dist、release、.rdd/goal-trees 运行态文件

- `apps/desktop/package.json` [新增] Electron 应用包：依赖清单（含 vitest / jsdom / Testing Library / eslint 系列）与 postinstall `electron-builder install-app-deps`
- `apps/desktop/electron.vite.config.ts` [新增] main / preload / renderer 三段 Vite 配置，`@shared` 别名指向 `src/shared`
- `apps/desktop/tsconfig.json` [新增] 根引用：references 到 node 与 web 两份子配置
- `apps/desktop/tsconfig.node.json` [新增] main + preload：Node 类型，commonjs 输出
- `apps/desktop/tsconfig.web.json` [新增] renderer：DOM 类型，ESNext 输出，`jsx: react-jsx`
- `apps/desktop/electron-builder.yml` [新增] Windows x64 NSIS：appId `com.handbyhand.desktop`、productName `手把手教学`、`asarUnpack: **/*.node`、非 oneClick
- `apps/desktop/vitest.config.ts` [新增] 两个 project：`main`（node 环境，跑 src/main 与 src/shared）与 `renderer`（jsdom + Testing Library，跑 src/renderer）
- `apps/desktop/eslint.config.js` [新增] flat config：typescript-eslint + react-hooks + react-refresh，`src/shared` 禁止 import Node/DOM 专有模块

- `apps/desktop/src/main/index.ts` [新增] 应用入口：单实例锁、`app.setName('HandByHand')`、`bootstrapApp()` 后**无论成败都** `registerIpcHandlers(ctx)` 并创建窗口（show:false → ready-to-show）、生产注入 CSP、before-quit `ctx.db?.close()`
- `apps/desktop/src/main/bootstrap.ts` [新增] `bootstrapApp(userData)`：**永不抛出**；解析 `dataDir = userData\data`、创建子目录、打开数据库并迁移；失败时返回 `AppContext{db:null, bootstrapError}`，成功返回 `{db, bootstrapError:null}`
- `apps/desktop/src/main/database.ts` [新增] `openDatabase()`：WAL、foreign_keys、integrity_check；`migrate()`：按 `PRAGMA user_version` 顺序应用只追加的迁移数组
- `apps/desktop/src/main/migrations/v1.ts` [新增] 迁移 v1：`library`、`recent_learning`、`settings` 三表（DDL 见技术方案）
- `apps/desktop/src/main/ipc.ts` [新增] **唯一接触 `ipcMain` 的文件**：`registerIpcHandlers(ctx)` 在两种模式下注册全部频道——`app.*` 永远真实；`db` 存在时绑定各 Repository，`db` 为 null 时对 `library.* / recent.* / settings.*` 注册统一拒绝器（`STORAGE_ERROR`）；统一 `IpcResult` 包装
- `apps/desktop/src/main/modules/library.ts` [新增] `createLibraryRepository(db)`（list / get / register / remove）+ `libraryHandlers(repo)` 纯 handler 表；`importedAt` 由主进程生成
- `apps/desktop/src/main/modules/recent.ts` [新增] `createRecentRepository(db)`（get / record / clear）+ `recentHandlers(repo)`；record 前校验课程在库
- `apps/desktop/src/main/modules/settings.ts` [新增] `createSettingsRepository(db)`（按命名空间 get / set JSON）+ `settingsHandlers(repo)`
- `apps/desktop/src/main/modules/app.ts` [新增] `appHandlers(ctx)`：`app.bootstrap`（db 为 null 时直接返回 error payload）、`app.getInfo`、`app.openDataDir`、`app.quit`——四者均不依赖 DB

- `apps/desktop/src/shared/schemas.ts` [新增] zod schema 与推导类型：`LibraryEntry`、`RecentLearning`、`AppInfo`、`BootstrapPayload`、各 IPC 入参；主进程校验与渲染层类型同源
- `apps/desktop/src/shared/api.ts` [新增] `DesktopApi` 接口：`window.desktop` 的形状，按域分组 `app（含 quit）/ library / recent / settings`
- `apps/desktop/src/shared/channels.ts` [新增] IPC 频道名常量（`APP_CHANNELS` / `DB_CHANNELS` 两组），禁止裸字符串
- `apps/desktop/src/shared/errors.ts` [新增] `IpcErrorCode`（含兜底 `UNKNOWN_ERROR`）、`IpcError`、跨 IPC 传输用 `IpcResult<T>`、`toIpcError()` 归一规则

- `apps/desktop/src/preload/index.ts` [新增] `contextBridge.exposeInMainWorld('desktop', api)`：逐方法 `invoke` 后解包 `IpcResult`，`ok:false` 时抛 `IpcError(code, message)` 实例（不依赖 Electron 的错误序列化）

- `apps/desktop/src/renderer/index.html` [新增] 入口 HTML：根节点 `<div id="root">`，CSP 由主进程注入（dev 跳过）
- `apps/desktop/src/renderer/src/main.tsx` [新增] 挂载 React 到根节点，引入 `global.css`
- `apps/desktop/src/renderer/src/env.d.ts` [新增] `interface Window { desktop: DesktopApi }` 声明
- `apps/desktop/src/renderer/src/App.tsx` [新增] `createHashRouter()`、`BootstrapGate`（loading / error 分支）、路由表、未知路径重定向到 `/`
- `apps/desktop/src/renderer/src/routes.ts` [新增] 路由常量与构造器：`homePath / libraryPath / settingsPath / studyPath(courseId, taskId?) / authorNewPath / authorPath(draftId)`
- `apps/desktop/src/renderer/src/lib/desktop.ts` [新增] `getDesktopApi()`：`window.desktop` 缺失时抛错，避免在浏览器里静默空转
- `apps/desktop/src/renderer/src/lib/course-primary-action.ts` [新增] 纯函数 `resolveCoursePrimaryAction(courseId, recent, hasLearningRecord)` → `{kind:'start'|'continue', label, path}`（D12 判定）
- `apps/desktop/src/renderer/src/hooks/useBootstrap.ts` [新增] 启动时调用 `app.bootstrap()`，暴露 `status / library / recent / appInfo / error / refresh()`
- `apps/desktop/src/renderer/src/hooks/useFeatureAvailability.ts` [新增] 功能可用性注册表：`features.ai` 默认 `false`，由 #2 后续置位；#1 只读
- `apps/desktop/src/renderer/src/hooks/useLearningRecordLookup.ts` [新增] 返回 `hasLearningRecord(courseId)`：S1 实现为 `recent?.courseId === courseId`；#4 交付后替换为进度表查询（扩展点）
- `apps/desktop/src/renderer/src/shell/AppShell.tsx` [新增] 导航母版（D11）：左侧固定导航 248px（<900px 折叠顶部横行）+ 右侧单列 `<Outlet/>`；`navItems` = 首页 / 课程库 / 设置；侧栏底部「本地存储状态」读 `appInfo`；视觉 token 由 UX `final.html` 提供
- `apps/desktop/src/renderer/src/pages/HomePage.tsx` [新增] 首页（h1「本地工作台」）：按 D12 判定表渲染课程概览 / `EmptyLibrary`、`RecentLearningCard` / `RecentAreaEmpty`
- `apps/desktop/src/renderer/src/pages/LibraryPage.tsx` [新增] 课程库：完整列表（课程项带 `primaryAction`）、名称即时过滤、空状态；「导入课程包」按钮打开 `ImportDialog`（不再用 URL 参数）
- `apps/desktop/src/renderer/src/pages/SettingsPage.tsx` [新增] 设置：S1 交付「本地数据」（`appInfo.dataDir` + 打开目录）与「关于」（版本）两段 + `sections` 预留槽
- `apps/desktop/src/renderer/src/pages/study/StudyPage.tsx` [新增] 学习页占位（#4 接管）：校验 `courseId` 在库、显示课程标题与「学习工作台由 #4 交付」、返回首页；课程缺失显示未找到
- `apps/desktop/src/renderer/src/pages/author/AuthorPage.tsx` [新增] 创作页占位（#8 接管）：`/author/new` 可辨识，返回首页
- `apps/desktop/src/renderer/src/components/PagePlaceholder.tsx` [新增] 通用占位：标题、说明、返回目标
- `apps/desktop/src/renderer/src/components/EmptyLibrary.tsx` [新增] 空状态三入口（文案按 UX §4）：导入课程包（`onImport`）/ 新建课程（→ `/author/new`）/ AI 生成（按 `features.ai` 禁用并说明原因）
- `apps/desktop/src/renderer/src/components/ImportDialog.tsx` [新增] 导入弹窗壳（UX §3.2 状态机宿主）：S1 `status:'unavailable'` 显示「导入功能由 #3 交付」+ 关闭；`ImportBackend` 注入点留给 #3
- `apps/desktop/src/renderer/src/components/RecentLearningCard.tsx` [新增] 最近学习卡：仅 `recent !== null` 且课程在库时渲染；课程名由 library 关联；点击进 `studyPath(courseId, taskId?)`
- `apps/desktop/src/renderer/src/components/RecentAreaEmpty.tsx` [新增] D12 槽位：`recent === null` 时替代卡片；默认渲染 `null`（隐藏），UX 定稿择「空态」时填文案
- `apps/desktop/src/renderer/src/components/CourseListItem.tsx` [新增] 课程行：标题、摘要、章节数、主操作按钮（`primaryAction.label` / `.path`）
- `apps/desktop/src/renderer/src/components/OpenCourseTransition.tsx` [新增] 打开过渡壳（UX `#opening`）：三步回调注入，S1 立即完成且无假进度文案；#4 接入真实加载
- `apps/desktop/src/renderer/src/components/ErrorView.tsx` [新增] 错误视图：`error.code` 白话说明 + `appInfo.dataDir` 路径 + 「打开目录」（`app.openDataDir`）/「退出」（`app.quit`）
- `apps/desktop/src/renderer/src/styles/global.css` [新增] 最小 reset 与 UX token 变量（颜色 / 圆角 / 间距 / 字体）落为 CSS 变量

- `apps/desktop/src/main/database.test.ts` [新增] 验证意图：迁移幂等、`user_version` 递增、损坏文件返回 `STORAGE_ERROR`
- `apps/desktop/src/main/modules/library.test.ts` [新增] 验证意图：register 成功 / 重复拒绝 / 空标题拒绝、remove 后 recent 级联清空
- `apps/desktop/src/main/modules/recent.test.ts` [新增] 验证意图：record 覆盖为单指针、未知课程拒绝且旧记录不变、非法时间拒绝
- `apps/desktop/src/renderer/src/lib/course-primary-action.test.ts` [新增] 验证意图：D12 四行判定表逐行成立（start / continue / 陈旧 recent 视同 null）
- `apps/desktop/src/renderer/src/pages/HomePage.test.tsx` [新增] 验证意图：空库 / 库非空无记录（无继续卡、全部「开始学习」）/ 有记录（卡片 + 继续）三态渲染

[新增] 56 | [修改] 0 | [删除] 0 | 新增依赖：electron、electron-vite、electron-builder、vite、react、react-dom、react-router-dom、better-sqlite3、zod、typescript；测试与检查：vitest、jsdom、@testing-library/react、@testing-library/jest-dom、eslint、typescript-eslint、eslint-plugin-react-hooks、eslint-plugin-react-refresh 及对应 @types（精确版本在 `apps/desktop/package.json` 锁定）

> 共享文件归属对齐：本任务 CTO n3 / UX n4 / QA n5 并行，产物文件集互不重叠——CTO 写 `design/desktop-cto.md` 与 `-decisions.md`；UX 写 `design/desktop-ux.md` 与 `design/mockups/`；QA 写 `tests/`。后续任务对 `src/shared/schemas.ts`、`channels.ts`、`api.ts`、`errors.ts`、`routes.ts`、`App.tsx`、`electron-builder.yml`、根 `package.json` 的扩展（追加命名空间 / 路由 / 频道 / 打包资源）属预期串行修改，由各任务在自己的变更地图声明；任何任务不得修改已应用的 `src/main/migrations/v1.ts`。

## 技术方案

**方案依据**：Electron 是本地优先桌面工作台的主流壳层（VS Code、Notion、Postman、Slack 均基于此；业界对比见 [OEA ADR-009](https://github.com/open-enterprise-architecture/OEA/blob/6ca79710f4af9f07562b54e285b44f5187e96916/adrs/ADR-009-client-app-framework.md)）。三层进程模型（main / preload / renderer）是 Electron 官方安全基线；本地结构化数据用 SQLite（WAL 模式）是桌面本地优先应用的事实标准，单引擎同时承载 #1 的库与记录、#4 的进度、#8 的草稿。IPC 契约按域分组并经 zod 在主进程边界校验，对应「防腐层」模式——渲染层输入一律视为不可信。错误以 `IpcResult` 值返回而非依赖异常跨 IPC 透传，依据 Electron 文档：主进程 `handle` 抛出的错误只会把 `message` 传到渲染层，`code` 等字段丢失。

### 架构与模块边界

```
┌─────────────────────────── Electron ────────────────────────────┐
│ Renderer（React SPA · sandbox:true · 无 Node 权限）              │
│   App.tsx ─ BootstrapGate（loading | ErrorView | AppShell）      │
│   AppShell（D11：左侧导航 248px + 右侧单列 Outlet）              │
│     ├ HomePage      D12 判定：概览/空态 · 继续学习卡/槽           │
│     ├ LibraryPage   列表+primaryAction · 过滤 · ImportDialog     │
│     ├ SettingsPage  本地数据 · 关于 · sections 槽                │
│     ├ StudyPage     占位 → #4 接管（经 OpenCourseTransition）     │
│     └ AuthorPage    占位 → #8 接管                               │
│   调用方向：组件 → hooks/lib → lib/desktop.ts → window.desktop.* │
├──────────────────── preload（contextIsolation:true）────────────┤
│   contextBridge.exposeInMainWorld('desktop', api)               │
│   invoke → IpcResult 解包：ok→value；!ok→throw IpcError(code)    │
├──────────────────── main（Node.js · TypeScript）────────────────┤
│   index.ts ─ bootstrap.ts（永不抛出）─ database.ts ─ migrations  │
│   ipc.ts（唯一 ipcMain 入口）                                     │
│     ├ appHandlers(ctx)            ← 不依赖 DB，两种模式都真实     │
│     └ db ∈ { handlers(repo)… } | rejectAll(DB_CHANNELS)          │
│   磁盘：                                                          │
│     %APPDATA%\HandByHand\data\app.db      ← #1（library/recent/settings，后续 #4/#8 表）
│     %APPDATA%\HandByHand\courses\<id>\     ← #3 拥有（包内容，不含个人数据）
│     %APPDATA%\HandByHand\projects\         ← #5 拥有（实践项目）
│     %APPDATA%\HandByHand\logs\             ← 日志                │
└──────────────────────────────────────────────────────────────────┘
```

```mermaid
flowchart LR
  subgraph R[Renderer]
    App[App.tsx] --> Gate{BootstrapGate}
    Gate -->|error| EV[ErrorView]
    Gate -->|ready| Shell[AppShell]
    Shell --> Home[HomePage]
    Shell --> Lib[LibraryPage]
    Shell --> Set[SettingsPage]
    App --> Study[StudyPage #4 占位]
    App --> Author[AuthorPage #8 占位]
    Home --> HB[useBootstrap]
    Lib --> HB
    Home --> PA[course-primary-action.ts]
    Lib --> PA
    HB --> DL[lib/desktop.ts]
    EV --> DL
  end
  DL -->|contextBridge| PL[preload/index.ts]
  PL -->|invoke + IpcResult 解包| IPC[main/ipc.ts]
  IPC --> MA[modules/app.ts ← ctx]
  IPC --> ML[modules/library.ts]
  IPC --> MR[modules/recent.ts]
  IPC --> MS[modules/settings.ts]
  MA --> DB[(database.ts)]
  ML --> DB
  MR --> DB
  MS --> DB
  DB --> FS[(app.db · WAL)]
```

调用方向只允许 **renderer → preload → main → database**；main 不反向调用 renderer；四个 module 之间不互相 import（`app.bootstrap` 聚合数据时通过 `ipc.ts` 注入 `LibraryRepository` 与 `RecentRepository` 实例）；module 文件不 import `ipcMain`，只导出纯 handler 表，便于单测。

### 关键契约

**1. 课程库条目 `LibraryEntry`**（`src/shared/schemas.ts`）

```ts
export const libraryEntrySchema = z.object({
  courseId: z.string().min(1).max(128),      // #3 生成，包内唯一；库内主键
  title: z.string().trim().min(1).max(200),  // 展示名，#3 从包 manifest 读取
  summary: z.string().max(500),              // 一句话介绍，允许空串
  chapterCount: z.number().int().min(0),
  packageVersion: z.number().int().min(1),   // 包格式版本，#3 定义
  contentDir: z.string().min(1).max(128)     // 相对 courses/ 的目录名，#3 决定，仅允许 [A-Za-z0-9._-]
    .regex(/^[A-Za-z0-9._-]+$/),
  importedAt: z.string().datetime(),         // ISO 8601 UTC；由 main 在 register 时生成
});
export type LibraryEntry = z.infer<typeof libraryEntrySchema>;
```

草稿不是 `LibraryEntry`：#8 以自己的迁移新增 `drafts` 表，并在 `LibraryPage` 注册草稿区（见「与 UX 目标态的衔接」）。

**2. 最近学习 `RecentLearning`**（同文件）

```ts
export const recentLearningSchema = z.object({
  courseId: z.string().min(1),            // 必须已存在于 library，否则 record 拒绝
  taskId: z.string().min(1).nullable(),   // null = 由 #4 决定首个可学任务
  taskTitle: z.string().min(1).max(200),
  studiedAt: z.string().datetime(),       // #4 传入"实际进入正式任务"的时刻
});
export type RecentLearning = z.infer<typeof recentLearningSchema>;
```

**`recent.record` 调用纪律（D12）**——#1 只提供存储，谁可写由下表约束，违反即为契约违规：

| 调用方 | 可否调用 | 时机 |
|---|---|---|
| #4 正式学习 | ✅ 唯一写入方 | 学习者**实际进入正式任务**时；仅打开课程目录、回顾已完成任务均不调用 |
| #3 导入课程包 | ❌ | 导入成功只调 `library.register`，不触碰 recent |
| #8 试学 / 创建草稿 | ❌ | 试学不参与最近学习（架构约定）；草稿创建不产生学习记录 |
| #9 AI 生成 | ❌ | 生成产物进入 #8 草稿，不产生学习记录 |

**3. 应用信息与启动载荷**（同文件）

```ts
export interface AppInfo {
  version: string;        // app.getVersion()
  dataDir: string;        // <userData>\data —— app.db 所在目录；对齐 UX 文案「%APPDATA%\HandByHand\data」
  userDataDir: string;    // <userData> 根，即 %APPDATA%\HandByHand
  platform: 'win32';
}
export type BootstrapStatus = 'ready' | 'error';
export interface BootstrapPayload {
  status: BootstrapStatus;
  appInfo: AppInfo;                          // 两种状态都可用（不依赖 DB）
  library: LibraryEntry[];                   // 按 importedAt DESC, title ASC；error 时为 []
  recent: RecentLearning | null;             // 无记录为 null，不构造伪记录；error 时为 null
  error: { code: IpcErrorCode; message: string } | null;  // error 时非 null；路径取 appInfo.dataDir
}
```

**4. 启动上下文 `AppContext`**（`src/main/bootstrap.ts`）

```ts
export interface BootstrapError {
  code: 'STORAGE_ERROR';
  message: string;        // 含失败阶段与可操作提示，如「数据库完整性检查失败」
  dataDir: string;
  cause?: string;         // 底层错误摘要（截断 300 字符）
}
export interface AppContext {
  dataDir: string;              // 总是有值（目录创建失败时为计算值，供 ErrorView 展示）
  userDataDir: string;
  db: Database | null;          // 存储失败时为 null
  bootstrapError: BootstrapError | null;
}
// bootstrapApp(userData: string): Promise<AppContext> —— 永不 reject
```

**5. 桌面 API `DesktopApi`**（`src/shared/api.ts`，preload 实现）

```ts
export interface DesktopApi {
  app: {
    bootstrap(): Promise<BootstrapPayload>;   // db 为 null 时返回 {status:'error', …}
    getInfo(): Promise<AppInfo>;              // 不依赖 DB
    openDataDir(): Promise<void>;             // shell.openPath(ctx.dataDir)；不依赖 DB；失败 reject STORAGE_ERROR
    quit(): Promise<void>;                    // app.quit()；触发 before-quit → ctx.db?.close()
  };
  library: {                                   // ↓ 三组在 db 为 null 时统一 reject STORAGE_ERROR
    list(): Promise<LibraryEntry[]>;
    get(courseId: string): Promise<LibraryEntry | null>;
    register(input: Omit<LibraryEntry, 'importedAt'>): Promise<LibraryEntry>;  // #3 调用
    remove(courseId: string): Promise<void>;  // #3 调用；级联清掉指向该课的 recent
  };
  recent: {
    get(): Promise<RecentLearning | null>;
    record(input: RecentLearning): Promise<void>;  // 仅 #4 调用，见调用纪律表
    clear(courseId?: string): Promise<void>;       // 带 courseId 时仅当指向该课才清
  };
  settings: {
    get<T = unknown>(namespace: string): Promise<T | undefined>;
    set<T = unknown>(namespace: string, value: T): Promise<void>;
  };
}
```

契约完整性保证：`DesktopApi` 的每个方法在 `ready` 与 `error` 两种启动模式下**都有已注册的处理器**，渲染层永远不会遇到 Electron 的「No handler registered」。

**6. 错误契约**（`src/shared/errors.ts`）

```ts
export type IpcErrorCode =
  | 'VALIDATION_FAILED'        // 入参不满足 schema；message 指出字段
  | 'LIBRARY_COURSE_EXISTS'    // register 时 courseId 已存在
  | 'LIBRARY_COURSE_NOT_FOUND' // get / remove 目标不存在
  | 'RECENT_COURSE_NOT_FOUND'  // record 的 courseId 不在库
  | 'STORAGE_ERROR'            // 数据库 / 文件系统失败，或启动降级模式下调用库依赖频道
  | 'UNKNOWN_ERROR';           // 兜底：未分类异常；出现即提示契约实现有缺口
export interface IpcError { code: IpcErrorCode; message: string }
export type IpcResult<T> = { ok: true; value: T } | { ok: false; error: IpcError };  // 跨 IPC 传输
export class IpcError extends Error { constructor(readonly code: IpcErrorCode, message: string) }  // 渲染层抛出
```

`toIpcError(e)` 归一规则（主进程 `ipc.ts` 的 `wrapHandler` 内调用）：

| 异常来源 | 映射 |
|---|---|
| zod `ZodError` | `VALIDATION_FAILED`，message = 首个 issue 的 `path: message` |
| 业务层主动返回的 `IpcError`（如 `LIBRARY_COURSE_EXISTS`） | 原样透传 |
| better-sqlite3 / Node 文件系统错误（`code` 以 `SQLITE_` 开头或存在 `errno`） | `STORAGE_ERROR` |
| 降级模式下库依赖频道被调用 | `STORAGE_ERROR`，message = `bootstrapError.message` |
| 其他未知 | `UNKNOWN_ERROR`，message = 原 `message` 截断 200 字符 |

preload 解包：`const r = await ipcRenderer.invoke(ch, …args); if (r.ok) return r.value; throw new IpcError(r.error.code, r.error.message);`。渲染层按 `e.code` 分支，不解析 message 文本。

**7. 数据表（`src/main/migrations/v1.ts`）**

```sql
CREATE TABLE library (
  course_id       TEXT PRIMARY KEY,
  title           TEXT NOT NULL,
  summary         TEXT NOT NULL DEFAULT '',
  chapter_count   INTEGER NOT NULL DEFAULT 0,
  package_version INTEGER NOT NULL,
  content_dir     TEXT NOT NULL,
  imported_at     TEXT NOT NULL
);
CREATE TABLE recent_learning (
  id          INTEGER PRIMARY KEY CHECK (id = 1),   -- 单指针：全表只允许一行
  course_id   TEXT NOT NULL REFERENCES library(course_id) ON DELETE CASCADE,
  task_id     TEXT,
  task_title  TEXT NOT NULL,
  studied_at  TEXT NOT NULL
);
CREATE TABLE settings (
  namespace TEXT PRIMARY KEY,
  value     TEXT NOT NULL                              -- JSON 文本，由仓储层 parse/stringify
);
```

`PRAGMA foreign_keys = ON` 必须在每个连接打开后设置（SQLite 默认关闭外键）。迁移只追加：`#4` 新增进度表、`#8` 新增草稿表时各加 `migrations/v2.ts`、`v3.ts`，不改 v1。

**8. 输入输出例**

| 调用 | 模式 | 输入 | 输出 / 拒绝 |
|---|---|---|---|
| `library.register` | ready | `{courseId:"agent-dev-101", title:"Agent 开发示范课", summary:"…", chapterCount:8, packageVersion:1, contentDir:"agent-dev-101"}` | `{…同输入, importedAt:"2026-12-26T12:00:00.000Z"}` |
| `library.register` 重复 | ready | 同上 courseId | 拒绝 `{code:"LIBRARY_COURSE_EXISTS", message:"课程 agent-dev-101 已在库中"}` |
| `library.register` 空标题 | ready | `title:"  "` | 拒绝 `{code:"VALIDATION_FAILED", message:"title: 不能为空"}` |
| `recent.record` | ready | `{courseId:"agent-dev-101", taskId:"t3", taskTitle:"配置模型", studiedAt:"2026-12-26T12:05:00.000Z"}` | `void`；`recent_learning` 唯一行被覆盖 |
| `recent.record` 课程不在库 | ready | `courseId:"ghost"` | 拒绝 `RECENT_COURSE_NOT_FOUND`；**旧行不变** |
| `recent.record` 非法时间 | ready | `studiedAt:"昨天"` | 拒绝 `VALIDATION_FAILED`；旧行不变 |
| `library.remove("agent-dev-101")` | ready | — | `void`；`recent_learning` 因外键级联同步清空 |
| `settings.set("ai", {...})` | ready | 任意可 JSON 序列化对象 | `void`；循环引用 → `VALIDATION_FAILED` |
| `app.bootstrap` | error | — | `{status:'error', appInfo, library:[], recent:null, error:{code:'STORAGE_ERROR', message}}` |
| `app.getInfo` / `app.openDataDir` / `app.quit` | error | — | 正常工作（不依赖 DB） |
| `library.list()` 及所有库依赖频道 | error | — | 拒绝 `{code:'STORAGE_ERROR', message:<bootstrapError.message>}` |

**9. 首页与课程库渲染判定（D12）**

| `library.length` | `recent`（且课程在库） | 课程区 | 「继续学习」区 | 课程项主操作 |
|---|---|---|---|---|
| 0 | 必为 null（外键保证） | `EmptyLibrary`（导入 / 新建 / AI 生成） | 不渲染卡片；渲染 `RecentAreaEmpty`（默认隐藏） | — |
| >0 | null | 课程列表 | **不渲染卡片**（D12）；渲染 `RecentAreaEmpty` | 全部「开始学习」→ `studyPath(courseId)` |
| >0 | `{X, t}` | 课程列表 | `RecentLearningCard`（X / t）→ `studyPath(X, t ?? undefined)` | X：「继续学习」→ `studyPath(X, t ?? undefined)`；其余「开始学习」 |
| >0 | 指向课程不在库（仅渲染层陈旧状态可致） | 课程列表 | 视同 null：不渲染卡片 | 全部「开始学习」 |

```ts
// src/renderer/src/lib/course-primary-action.ts —— 纯函数，无副作用
export type CoursePrimaryAction =
  | { kind: 'start';    label: '开始学习'; path: string }   // path = studyPath(courseId)
  | { kind: 'continue'; label: '继续学习'; path: string };  // path = studyPath(courseId, taskId ?? undefined)
export function resolveCoursePrimaryAction(
  courseId: string,
  recent: RecentLearning | null,
  hasLearningRecord: (courseId: string) => boolean,
): CoursePrimaryAction;
export function resolveEffectiveRecent(recent: RecentLearning | null, library: LibraryEntry[]): RecentLearning | null;
// recent 指向的课程不在库 → null
```

`hasLearningRecord` 由 `useLearningRecordLookup()` 提供：S1 实现 `(id) => recent?.courseId === id`（#4 未交付，仅有单指针可依据）；#4 交付后替换为按进度表查询，使多门课可同时显示「继续学习」。`RecentAreaEmpty` 默认 `return null`；D12 规定「最近区域为空态或隐藏由 UX 在两稿对齐后择一」，UX 选空态时只改该组件文案，不动判定逻辑。

### 算法和分支

**启动序列（统一降级路径，C1）**——≥3 方，含失败分支：

```mermaid
sequenceDiagram
  participant M as main/index.ts
  participant B as bootstrap.ts
  participant DB as database.ts → app.db
  participant I as ipc.ts
  participant R as Renderer App.tsx
  M->>M: requestSingleInstanceLock() 失败 → 聚焦已有实例并退出
  M->>M: app.setName('HandByHand')；userData = getPath('userData')
  M->>B: bootstrapApp(userData)  ※永不 reject
  B->>B: dataDir = userData\data；mkdir data/ courses/ projects/ logs/
  B->>DB: openDatabase(dataDir/app.db)：WAL、foreign_keys=ON、integrity_check
  alt mkdir / 打开 / integrity_check / migrate 任一失败
    DB-->>B: StorageError(message)
    B-->>M: AppContext{db:null, dataDir, userDataDir, bootstrapError:{code:'STORAGE_ERROR', message, dataDir}}
  else 全部成功
    B->>DB: migrate()：按 user_version 顺序应用 version > 当前 的迁移（各自事务内）
    B-->>M: AppContext{db, dataDir, userDataDir, bootstrapError:null}
  end
  M->>I: registerIpcHandlers(ctx)  ※两种状态都调用，无分支跳过
  I->>I: 注册 app.*（bootstrap / getInfo / openDataDir / quit）
  alt ctx.db = null
    I->>I: library.* / recent.* / settings.* ← rejectAll(DB_CHANNELS, bootstrapError)
  else ctx.db ≠ null
    I->>I: library.* / recent.* / settings.* ← 各 Repository 的 handlers(repo)
  end
  M->>M: createWindow(show:false) + 生产注入 CSP
  M->>R: loadFile(index.html)
  R->>I: window.desktop.app.bootstrap()
  alt ctx.db = null
    I-->>R: BootstrapPayload{status:'error', appInfo, library:[], recent:null, error:{code:'STORAGE_ERROR', message}}
    R->>R: BootstrapGate 渲染 ErrorView（appInfo.dataDir 路径 + 打开目录 + 退出）
    R->>I: app.openDataDir() / app.quit() → 可用
  else ctx.db ≠ null
    I->>DB: library.list() ∥ recent.get()
    I-->>R: BootstrapPayload{status:'ready', appInfo, library, recent, error:null}
    R->>R: HomePage 按 D12 判定表渲染
  end
  R-->>M: ready-to-show
  M->>M: window.show()
  Note over M,DB: before-quit → ctx.db?.close()（db 为 null 时跳过）
```

**IPC 注册与降级模式**（`src/main/ipc.ts`，C1）

```ts
export function registerIpcHandlers(ctx: AppContext): void {       // 唯一 ipcMain 入口
  const appMap = appHandlers(ctx);                                 // 不依赖 DB
  const dbMap = ctx.db
    ? { ...libraryHandlers(createLibraryRepository(ctx.db)),
        ...recentHandlers(createRecentRepository(ctx.db)),
        ...settingsHandlers(createSettingsRepository(ctx.db)) }
    : rejectAll(DB_CHANNELS, ctx.bootstrapError ?? fallbackStorageError(ctx));  // 每频道返回 {ok:false,error:{code:'STORAGE_ERROR',message}}
  for (const [channel, handler] of Object.entries({ ...appMap, ...dbMap })) {
    ipcMain.handle(channel, wrapHandler(handler));                 // try→{ok:true,value} | catch→{ok:false,error:toIpcError(e)}
  }
}
```

`appHandlers(ctx)` 的 `bootstrap`：`ctx.db` 为 null → 直接返回 error payload（不访问 DB）；否则并行 `library.list()` / `recent.get()`。`rejectAll` 的存在意义：让 `DesktopApi` 在两种模式下契约完整，渲染层得到的是语义正确的 `STORAGE_ERROR`，而不是 Electron 内部的「No handler registered」。

**课程库列表与查找**

- `list()`：`SELECT … FROM library ORDER BY imported_at DESC, title ASC`，稳定排序。
- 名称过滤在渲染层：`title.toLocaleLowerCase().includes(q.trim().toLocaleLowerCase())`，`q` 为空返回全部。理由：课程库规模为百级，无需每次按键走 IPC；阈值约定——条目超过 2000 时再改为 SQL `LIKE`（记入风险提示）。
- `register()`：事务内 `INSERT`；主键冲突 → `LIBRARY_COURSE_EXISTS`。#3 若需「替换」，必须先调 `remove()`，策略由 #3 定义。
- `remove()`：事务内 `DELETE FROM library WHERE course_id=?`；`recent_learning` 由 `ON DELETE CASCADE` 自动清理。是否同时删除 `courses/<id>/` 目录由 #3 决定（它拥有该目录）。

**最近学习语义（验收 2 + D12）**

- 表中永远只有 `id=1` 一行；`record()` 为 `INSERT … ON CONFLICT(id) DO UPDATE`。
- 写入前校验顺序：① zod 结构 → ② `SELECT 1 FROM library WHERE course_id=?` → ③ 写入。任一步失败即 reject 且**不写**，旧指针保持（对应 UX §1「课程缺失时留在首页并提示」与 `return` 链路「保存失败不覆盖原记录」）。
- 「不混用进度」由两处共同保证：进度数据归 #4 按 `courseId` 分表/分行存储；#1 的 recent 只是单指针，不携带任何进度字段。
- 唯一写入方为 #4 正式学习（见调用纪律表）；#1 侧不提供「试学标志」参数，避免误用。

**路由与页面状态**

| 路径 | 页面 | 归属 | S1 交付状态 |
|---|---|---|---|
| `/` | HomePage（h1「本地工作台」） | #1 | 完整（D12 判定表） |
| `/library` | LibraryPage | #1 | 完整；「导入课程包」打开 `ImportDialog`（S1 `unavailable` 态） |
| `/settings` | SettingsPage | #1 | 「本地数据」「关于」完整；其余段待 #2 / PM 确认 |
| `/study/:courseId`（`?task=<taskId>`） | StudyPage | #4 | 占位：校验课程在库 → 标题 + 说明 + 返回；缺失 → 未找到 |
| `/author/new`、`/author/:draftId` | AuthorPage | #8 | 占位：可辨识 + 返回 |
| 其他 | — | #1 | 重定向 `/` |

Hash 路由（`createHashRouter`）：`file://` 加载下无需自定义协议，dev / prod 行为一致，刷新不丢路径。`studyPath(courseId, taskId?)` 是「继续 / 开始学习」入口的唯一构造器（UX §1 入口表第一行），#4 不得自行拼字符串。首页 → 学习页的切换经 `OpenCourseTransition` 覆层：`navigate(studyPath(...))` 前挂载，StudyPage `mounted` 信号到达后卸载；S1 步骤文案为「正在打开课程」且无进度百分比。

**与 UX 目标态的衔接（X2 / X3）**

| UX 目标态（`final.html` / 附件） | S1 交付（#1） | 归属与接入点 |
|---|---|---|
| 导入：校验中 → 权限请求 → 允许 / 拒绝（`#denied`）/ 取消 → 导入中 → 入库 + 轻提示 | `ImportDialog` 壳，`status:'unavailable'`：「导入功能由 #3 交付」+ 关闭；入口按钮可辨识 | #3 实现 `ImportBackend`（选包 / 校验 / 授权 / 入库 → `library.register`）；授权执行归 #5；拒绝态文案由 UX 定稿提供 |
| 打开过渡 `#opening`（三步勾选，可取消） | `OpenCourseTransition` 覆层壳；步骤回调注入，S1 立即完成 | #4 接入真实加载步骤（读取结构 / 恢复位置） |
| 草稿卡进入课程库 `#draft-card` | 不在 `library` 表；`/author/new` 占位可辨识 | #8 新增 `drafts` 表（迁移 v2+）并在 `LibraryPage` 注册草稿区 |
| 侧栏「本地存储状态」徽标 | `AppShell` 读 `appInfo`，AppShell 可见即 `ready` | #1 ✅（存储失败时整页为 ErrorView，不存在「未就绪」的 AppShell） |
| 设置「本地数据位置 + 打开文件夹」 | 「本地数据」段：`appInfo.dataDir` + 打开目录按钮 + 轻提示 | #1 ✅ |
| 设置「学习记录」 | 未纳入 S1 | #4 进度数据就位后补段 |
| 设置「主题」（跟随系统 / 浅 / 深） | 未纳入 S1；需求未列 | PM 确认纳入后：`settings.ui.theme` + `features` 同款注册表 + `AppShell` 挂 `data-theme` |
| 设置「占用空间」 | 未纳入 S1；需求未列 | PM 确认纳入后：`app.getStorageUsage()` 主进程递归统计 `dataDir` / `courses/` / `projects/` |

**AI 可用性与降级（R26）**

- `useFeatureAvailability` 维护 `features: { ai: boolean }`，初始 `{ ai: false }`。#2 交付后在其设置加载处调用 `setFeature('ai', true/false)`；#1 的所有页面只读该值。
- 唯一消费点：`EmptyLibrary` 的「AI 生成课程」入口——`features.ai === false` 时 `disabled` + 可聚焦的说明文本「未配置 AI 服务」（UX §4 文案），**不隐藏**。
- 导航、首页、课程库、设置、创作占位的可达性不依赖 `features.ai`。

**数据边界（F9）**

- 个人数据只在 `app.db`（库索引、最近学习、设置；后续进度与草稿）；`courses/<id>/` 只放包内容。#3 导出时只读 `courses/<id>/`，凭证与进度天然不在导出面。
- `library` 表不存任何凭证、进度、试学字段；`settings` 按命名空间隔离，`ai` 命名空间的加密与脱敏由 #2 负责。

### 配置和上线

| 项 | 值 | 说明 |
|---|---|---|
| `app.setName` | `'HandByHand'` | 固定 `userData = %APPDATA%\HandByHand`，避免 productName 中文进入路径 |
| `dataDir` | `<userData>\data` | `app.db` 所在目录；`AppInfo.dataDir` 与 UX 文案一致 |
| 窗口 | 1280×800，min 1024×700，`show:false`，title `手把手教学` | ready-to-show 后显示，避免白屏；UX 窄屏 <900px 为响应式回归，不作产品承诺 |
| 安全 | `contextIsolation:true`、`nodeIntegration:false`、`sandbox:true`、`webSecurity:true`、无 webviewTag | Electron 官方安全清单 |
| CSP（生产） | `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' https: http:` | 由 main 经 `onHeadersReceived` 注入；dev 模式跳过以允许 HMR。`connect-src` 放开 https/http 是为 #7/#9 调用用户自配模型服务（#2 可收紧） |
| 单实例 | `app.requestSingleInstanceLock()` | 第二次启动聚焦已有窗口 |
| 打包 | electron-builder，`win.target: nsis`，`x64`，`oneClick:false`，`asarUnpack: ['**/*.node']`，`deleteAppDataOnUninstall:false` | better-sqlite3 的 `.node` 必须解包 |
| 原生模块 | postinstall `electron-builder install-app-deps` | 升级 Electron 大版本后必跑 Step 2 验证 |
| 测试 | `vitest.config.ts` 两 project：`main`（node）跑 `src/main/**` + `src/shared/**`；`renderer`（jsdom + Testing Library）跑 `src/renderer/**` | `HomePage.test.tsx` 需 DOM 环境 |
| 静态检查 | `eslint.config.js` flat config；`src/shared/**` 禁止 import `node:*`、`electron`、DOM 专有全局 | 保证 shared 两侧可用 |
| 依赖版本 | Electron 当前稳定大版本、React 19、TypeScript 5.x、zod 3.x、better-sqlite3 最新；全部锁精确版本 | 减少原生模块与 Electron 版本错位 |

**实施约束（来自 docs/code-quality.md）**：每个 IPC handler ≤50 行——zod 校验、仓储调用、错误映射分别抽函数；布尔变量以 `is/has/should/can` 开头；不出现 `Manager`、`Utils` 命名（本设计用 `Repository`、`bootstrapApp`、`registerIpcHandlers`、`xxxHandlers`）。

## 实施步骤

### Step 1 — 工程骨架

- **依赖和位置**：无依赖。根 `package.json`、`pnpm-workspace.yaml`、`tsconfig.base.json`、`.gitignore`；`apps/desktop/` 下 `package.json`、三份 tsconfig、`electron.vite.config.ts`、`electron-builder.yml`、`vitest.config.ts`、`eslint.config.js`。
- **动作与约束**：pnpm 工作区脚本转发到 `apps/desktop`（`test` → `vitest run`，`lint` → `eslint .`）；`electron-vite` 三段配置，`@shared` 别名用 `resolve.alias` 指向 `src/shared`；`vitest.config.ts` 用 `projects` 定义 `main` / `renderer` 两环境；ESLint flat config 对 `src/shared/**` 加 `no-restricted-imports`。此时 `src/main/index.ts` 只需最小 `app.whenReady().then(createWindow)` 打印 Hello。
- **验证**：`pnpm install && pnpm dev` 打开空窗口显示 Hello；`pnpm typecheck` 零错误；`pnpm lint` 零错误；`pnpm test` 对空测试目录零失败；`pnpm build` 产出 `dist/`。通过后 Step 2 可开始。

### Step 2 — 数据层与启动序列（C1）

- **依赖和位置**：Step 1。新增 `src/shared/schemas.ts`、`errors.ts`、`src/main/database.ts`、`migrations/v1.ts`、`bootstrap.ts`；改写 `src/main/index.ts`。
- **动作与约束**：`bootstrapApp(userData)` **永不 reject**：按「mkdir → openDatabase（WAL + foreign_keys + integrity_check）→ migrate」顺序执行，任一步 `try/catch` 后返回 `{db:null, dataDir, userDataDir, bootstrapError}`，全部成功返回 `{db, bootstrapError:null}`；`dataDir` 在 mkdir 之前即计算得出，保证 ErrorView 有路径可显示。`openDatabase()` 抛出的错误带阶段标记（`'mkdir' | 'open' | 'integrity' | 'migrate'`），写入 `bootstrapError.message`。`migrate()` 读取 `PRAGMA user_version`，对 `migrations[]` 中 `version > current` 的项在 `BEGIN/COMMIT` 内执行 `up(db)` 并 `PRAGMA user_version = version`。`index.ts`：单实例锁 → `app.setName` → `const ctx = await bootstrapApp(...)` → **无条件** `registerIpcHandlers(ctx)` → 创建窗口（`show:false` → `ready-to-show` → `show()`）→ `before-quit` 中 `ctx.db?.close()`。
- **验证**：删除 `%APPDATA%\HandByHand` 后启动 → 生成 `data/app.db`，`PRAGMA user_version` 为 1，三表存在；再次启动日志无「apply migration」；向 `app.db` 写入随机字节后启动 → 日志出现 `bootstrapError.stage='integrity'`，窗口仍创建，进程不退出。通过后 Step 3 可开始。

### Step 3 — IPC、仓储与 preload（C1 / C3）

- **依赖和位置**：Step 2。新增 `src/shared/channels.ts`、`api.ts`、`src/main/ipc.ts`、`src/main/modules/{app,library,recent,settings}.ts`、`src/preload/index.ts`、`src/renderer/src/env.d.ts`、`src/renderer/src/lib/desktop.ts`。
- **动作与约束**：每个 module 导出 `createXxxRepository(db)` 与 `xxxHandlers(repo): Record<Channel, Handler>`，**不 import `ipcMain`**；`ipc.ts` 按技术方案「IPC 注册与降级模式」实现：`appHandlers(ctx)` 永远真实，`ctx.db` 为 null 时 `rejectAll(DB_CHANNELS, ctx.bootstrapError)`，`wrapHandler` 把返回值包成 `IpcResult`。`library.register` 用 `libraryEntrySchema.omit({importedAt:true})` 校验入参，`importedAt = new Date().toISOString()`。`recent.record` 按「校验→查库→upsert」三步，`INSERT INTO recent_learning (id, …) VALUES (1, …) ON CONFLICT(id) DO UPDATE SET …`。`app.bootstrap` 接收注入的 `LibraryRepository`、`RecentRepository`，`ctx.db` 为 null 时直接组装 error payload。preload 逐方法 `contextBridge` 暴露并解包 `IpcResult`（`ok:false` → `throw new IpcError(code, message)`），类型必须与 `DesktopApi` 完全一致（`satisfies DesktopApi`）。
- **验证**：ready 模式下在 DevTools 执行「输入输出例」前 8 行，结果逐行一致；再用 Step 2 的损坏库启动（error 模式）执行后 3 行：`app.bootstrap` 返回 `status:'error'` 且 `appInfo.dataDir` 非空；`app.getInfo()` 正常；`library.list()` 拒绝 `code==='STORAGE_ERROR'`（**不是** `UNKNOWN_ERROR`）；`app.quit()` 使进程退出。通过后 Step 4 可开始。

### Step 4 — 导航母版、路由与启动门（D11 / C3）

- **依赖和位置**：Step 3。新增 `src/renderer/index.html`、`src/renderer/src/main.tsx`、`App.tsx`、`routes.ts`、`hooks/useBootstrap.ts`、`hooks/useFeatureAvailability.ts`、`shell/AppShell.tsx`、`components/PagePlaceholder.tsx`、`components/ErrorView.tsx`、`styles/global.css`。
- **动作与约束**：`App.tsx` 用 `createHashRouter(routes)`，顶层 `useBootstrap()`；`status==='loading'` 渲染加载态，`'error'` 渲染 `ErrorView`（按 `error.code` 查白话表 + `appInfo.dataDir` + 「打开目录」→ `app.openDataDir()` 成功后轻提示「已打开本地数据文件夹」/ 失败内联提示 + 「退出」→ `app.quit()`），`'ready'` 渲染 `AppShell`。`AppShell` 按 D11：左侧固定导航 248px，`navItems` 从 `routes.ts` 读（首页 `/`、课程库 `/library`、设置 `/settings`），`NavLink` 标记当前项（`aria-current="page"`），侧栏底部「本地存储状态」读 `appInfo.dataDir` 作 title；`<900px` 折叠为顶部横行（CSS 媒体查询）；内容区 `<Outlet/>`。颜色 / 圆角 / 间距 token 以 CSS 变量落在 `global.css`，取值从 UX `final.html` 读取。占位页 `StudyPage`、`AuthorPage` 挂上路由。
- **验证**：依次访问 `/`、`/library`、`/settings`、`/study/任意`、`/author/new` 均渲染且 `aria-current` 正确；访问 `/nope` 回到 `/`；窗口缩到 880px 宽侧栏折叠为顶部横行；用 Step 2 的损坏库启动 → 显示 ErrorView，路径为 `…\HandByHand\data`，「打开目录」在资源管理器打开该目录，「退出」关闭进程。通过后 Step 5 可开始。

### Step 5 — 首页、课程库、最近学习与导入壳（D12 / X2）

- **依赖和位置**：Step 4。新增 `pages/HomePage.tsx`、`pages/LibraryPage.tsx`、`lib/course-primary-action.ts`、`hooks/useLearningRecordLookup.ts`、`components/EmptyLibrary.tsx`、`components/RecentLearningCard.tsx`、`components/RecentAreaEmpty.tsx`、`components/CourseListItem.tsx`、`components/ImportDialog.tsx`、`components/OpenCourseTransition.tsx`。
- **动作与约束**：`HomePage` 读 `useBootstrap()`：`effectiveRecent = resolveEffectiveRecent(recent, library)`；`library.length === 0` → `EmptyLibrary`，否则课程概览（前 N 条 `CourseListItem` + 「查看全部课程」→ `/library`）；`effectiveRecent !== null` → `RecentLearningCard`（课程名由 library 关联，点击 `navigate(studyPath(courseId, taskId ?? undefined))`），否则 `RecentAreaEmpty`（默认 `null`）。每个 `CourseListItem` 的 `primaryAction = resolveCoursePrimaryAction(courseId, effectiveRecent, hasLearningRecord)`，按钮文案与路径均来自该函数。`LibraryPage` 渲染完整列表 + 搜索框（受控输入，过滤在渲染层）+ 空状态；「导入课程包」按钮（页头操作区与 `EmptyLibrary` 均有）打开 `ImportDialog`，S1 固定 `status:'unavailable'`。`OpenCourseTransition` 在 `start/continue` 点击时挂载，`StudyPage` 挂载后经 context 信号卸载；可取消（返回首页）。
- **验证**：空库启动 → 三个入口可辨识，AI 入口 `disabled` 且说明可见；Step 3 注册两门课 A、B（无 recent）→ 首页**无**继续学习卡，两门课按钮均为「开始学习」，点击进入 `/study/A`（无 `task` 参数）；课程库搜索「Agent」只剩匹配项；record `{A,t1}` → 卡片出现显示 A/t1，A 的按钮变「继续学习」，B 仍「开始学习」；点卡片进入 `/study/A?task=t1`；点「导入课程包」→ 弹窗显示「导入功能由 #3 交付」并可关闭；remove A → 卡片消失，B 仍「开始学习」。通过后 Step 6 可开始。

### Step 6 — 设置页

- **依赖和位置**：Step 4。新增 `pages/SettingsPage.tsx`。
- **动作与约束**：渲染「本地数据」段：`appInfo.dataDir`、「打开数据目录」按钮（调 `app.openDataDir()`，成功轻提示、失败内联提示）；「关于」段：应用名、`appInfo.version`。预留 `sections: SettingsSection[]`（`{ key, title, render }`），S1 含上述两段；#2 后续追加 `ai` 段，「主题 / 占用空间 / 学习记录」待 PM 确认后追加。页面不读取任何 AI 状态。
- **验证**：无 `settings.ai` 时设置页可达、目录与版本正确、点击按钮在资源管理器打开目录并出现轻提示。通过后 Step 7 可开始。

### Step 7 — 打包与端到端验证

- **依赖和位置**：Step 1–6。无新文件，只运行 `electron-builder.yml`。
- **动作与约束**：`pnpm build` 产出 NSIS 安装包；安装到干净 Windows 11 虚拟机（无 Node、无 Edge WebView 依赖问题——Electron 自带 Chromium）。
- **验证**：见下节 V1–V10。

## 验证与回归

| # | 场景 | 准备 / 操作 | 可判定预期 | 对应 |
|---|---|---|---|---|
| V1 | 验收 1：新装无登录无 AI | 删除 `%APPDATA%\HandByHand`，安装并首次启动 | 直达首页（h1「本地工作台」）；无任何登录/账号提示；导航可到课程库与设置；首页显示导入 / 新建 / AI 生成三入口，AI 入口禁用并说明 | Step 4/5/6 |
| V2 | 验收 2：按名称找到并打开 | 经 Step 3 注册「Agent 开发示范课」「Python 入门」；课程库输入「agent」 | 只剩「Agent 开发示范课」；点击「开始学习」进入 `/study/agent-dev-101`（无 `task`）占位且标题正确 | Step 5 |
| V3 | 验收 2：最近学习指向最近实际学习 | 依次 record `{B,t2}`、`{A,t1}`，再 record `{B,t3}` | 卡片依次显示 A/t1 → B/t3；进度字段不出现在卡片；被指向课程的按钮为「继续学习」 | Step 3/5 |
| V4 | 验收 3：重启保留 | V3 后关闭窗口（Windows 下关闭即退出）→ 重新启动 | 课程库仍有 A、B；卡片仍为 B/t3；点击进入 `/study/B?task=t3` | Step 2/5 |
| V5 | 边界：不虚构 / 不误写 | 空库启动；record `{ghost}`；register 空标题 | 无「最近」卡；record 拒绝且旧值不变；register 拒绝 | Step 3/5 |
| V6 | R26：AI 不可用 | 不配置任何 AI（`features.ai=false`） | 首页、课程库、设置、`/author/new` 占位均可达；仅 AI 入口禁用 | Step 5/6 |
| V7 | 存储：损坏不静默（C1 全链路） | 向 `app.db` 写入随机字节后启动 | `app.bootstrap()` 返回 `status:'error'` + `code:'STORAGE_ERROR'`（非 `UNKNOWN_ERROR`）；ErrorView 显示 `…\HandByHand\data`；「打开目录」成功打开；「退出」结束进程；原文件未被重建或删除 | Step 2/3/4 |
| V8 | 旧行为回归 | 无（全新仓库） | 后续任务新增迁移时重跑 Step 2 验证，确认 `user_version` 单调递增且 v1 未被修改 | — |
| V9 | D12：库非空、无学习记录（X1） | 注册 A、B，不 record | 首页无「继续学习」卡（`RecentAreaEmpty` 渲染 null，DOM 无卡片）；A、B 按钮均「开始学习」；进入 `/study/A` 无 `task` 参数 | Step 5 |
| V10 | 降级契约完整（C1 / C3） | V7 的损坏库状态下，DevTools 逐一调用 `DesktopApi` 全部 13 个方法 | `app.*` 4 个正常；`library.* / recent.* / settings.*` 9 个全部 reject `code==='STORAGE_ERROR'`；无一例 `UNKNOWN_ERROR` 或「No handler registered」 | Step 3 |

**人工核验**：V1、V4、V7 需在真实安装包上执行；开发态（`pnpm dev`）可覆盖 V2/V3/V5/V6/V9/V10。设计阶段不宣称测试已通过。

## 自检结果

### 交互点

| 新设计环节 | 已有功能 | 共享元素 | 交互方式 | 推演结论 |
|---|---|---|---|---|
| 全部 | 无（全新仓库） | — | — | 本设计与已有功能无交互点，跳过冲突推演 |
| `app.bootstrap` 聚合 | `library` / `recent` 仓储 | 同一 SQLite 连接 | 经 `ipc.ts` 构造注入，不互相 import | 无循环依赖 |
| `recent.record` | `library` 表 | `course_id` 外键 | 校验→查库→写入 | 失败不写，旧值保留；级联删除闭环 |
| `resolveCoursePrimaryAction` | `recent` + `library`（渲染层） | 同一 `useBootstrap` 状态 | 纯函数派生 | 陈旧 recent 视同 null；无双写 |
| `features.ai` | `EmptyLibrary` | 同一渲染状态 | 单向只读 | 无多处写入 |
| 占位页 `StudyPage` / `AuthorPage` | #4 / #8 未来实现 | 同一路由文件 | 整文件替换，路由不变 | 归属清晰，无双写 |
| `ImportDialog` / `OpenCourseTransition` | #3 / #4 未来实现 | 组件壳 + 注入点 | 替换 backend / 步骤回调，壳不动 | 归属清晰 |

### 多策略一致性（存储层守卫，含降级模式）

| 一致性维度 | zod 校验层 | 仓储层 | 降级拒绝器层 | preload 解包层 | 结论 |
|---|---|---|---|---|---|
| 生效周期 | 每次调用 | 连接生命周期 | `ctx.db===null` 期间 | 每次调用 | 一致（均即时） |
| 状态传播 | 失败即返回，无写入 | 事务失败回滚 | 不接触 DB | 原样传递 `IpcResult` | 闭环：任一层失败均无半写状态 |
| 执行顺序 | 1 | 2 | （替代 1–2） | 3 | 合理 |
| 错误隔离 | `VALIDATION_FAILED` | `STORAGE_ERROR` / 业务码 | `STORAGE_ERROR` | 不改码 | 分级清晰，渲染层可区分 |

### 返工修订记录（第 1 版 → 第 2 版）

| 审查项 | 严重度 | 修订内容 | 落点 |
|---|---|---|---|
| C1 存储失败分支三处口径不一 | blocking | 统一降级路径：`bootstrapApp()` 永不抛出，返回 `AppContext{db:null, bootstrapError}`；`registerIpcHandlers(ctx)` 两种模式都调用，`app.*` 永远真实，库依赖频道 `rejectAll → STORAGE_ERROR`；payload 经 `app.bootstrap()` 返回；`before-quit → ctx.db?.close()`；补 V7 全链路与 V10 降级契约 | 关键契约 3/4/5、启动序列图、「IPC 注册与降级模式」、Step 2/3、变更地图 `bootstrap.ts` / `ipc.ts` 行 |
| X1 继续学习回退规则互斥 | blocking → D12 裁定 | 维持本设计口径并补齐：D12 判定表、`resolveCoursePrimaryAction` / `resolveEffectiveRecent` 纯函数、`useLearningRecordLookup` 扩展点（#4 替换）、`RecentAreaEmpty` 槽、`recent.record` 调用纪律表、V9 | 需求概述、关键契约 2/9、Step 5、V9 |
| C2 缺 vitest / eslint 配置 | advisory | 新增 `vitest.config.ts`（node + jsdom 两 project）、`eslint.config.js` 与依赖；根脚本对齐 | 变更地图、配置和上线、Step 1 |
| C3 ① 无退出通道 | advisory | `DesktopApi.app.quit()` IPC | 关键契约 5、ErrorView、Step 4 |
| C3 ② 兜底错误码未定 | advisory | 新增 `UNKNOWN_ERROR`；`toIpcError()` 归一规则表；`IpcResult` 值返回替代异常跨 IPC | 关键契约 6、Step 3 |
| C3 ③ `dataDir` 取值未写明 | advisory | `AppInfo.dataDir = <userData>\data`（对齐 UX 文案），另给 `userDataDir` | 关键契约 3、配置和上线 |
| C4 引用已收窄的 ux-plan links | advisory | 改引 UX 附件 §1「跨任务入口约定」表；`ux-plan.json links: []` 如实记录 | 现状与影响、路由与页面状态 |
| X2 UX 目标态与 S1 深度不一致 | advisory | 新增「与 UX 目标态的衔接」表；`ImportDialog`（替代 `?import=1`）、`OpenCourseTransition` 壳；草稿卡登记为 #8 接入点 | 衔接表、变更地图、路由表 |
| X3 设置页段清单不一致 | advisory | S1 明确「本地数据」+「关于」；主题 / 占用空间 / 学习记录标为目标态并给出纳入后的契约方向 | 衔接表、Step 6 |

## 驳回记录

| 轮次 | 日期 | 发起方 | 理由 | 被驳回方回应 | 最终裁决 | 状态 |
|------|------|--------|------|-------------|----------|------|
| 1 | 2026-12-26 | AUDITOR-DELEGATED（设计审查·S1） | verdict=fail：C1 存储失败分支三处口径不一、ErrorView 恢复路径无法按图实施（blocking）；X1 继续学习回退规则与 UX 互斥（blocking，D12 裁定维持 CTO）；C2/C3/C4/X2/X3 advisory | 同意，按此修改。第 2 版统一降级路径、按 D12 补齐判定与调用纪律、逐条落实 advisory，见「返工修订记录」 | 待设计审查复验 | 已驳回 |

> 空表为驳回协议占位：发生驳回时按 `rdd-engine/references/rejection-protocol.md` 在此追加行。路由状态只活在 task.json，本文档不承载流转字段。


## 任务 #1 · UX · design/desktop-ux.md

# 设计附件 — 桌面应用与本地工作台

---
requirement_id: 1
priority: 高
depends_on: []
status: active
role: ux
design_date: 2026-12-26
source_mode: 创作者（无参考图；纯业务需求 + 从零建立整页）
acceptance_ref: requirements/desktop.md（对齐验收标准 1/2/3）
---

## 需求覆盖映射

| 需求 ID | 本文档负责范围 | 对应章节 / 定稿稿 | 关联文档 |
|---------|--------------|------------------|---------|
| R01 | Windows 优先的桌面客户端外壳：整页导航母版、桌面与窄屏两档布局、无浏览器地址栏依赖 | final.html（导航母版） | [design/desktop-cto.md](desktop-cto.md)（Electron + React 壳层；本稿为其渲染层视觉与交互入口） |
| R02 | 首页与课程库的导入、查看、继续学习入口；最近学习仅由 #4 写入的真实正式学习记录驱动 | final.html + §3.5 流程 | 同上 |
| R17 | 本地优先的可感知表达：侧栏本地存储状态、设置-本地数据、分享需手动导出 | final.html + §4 文案口径 | 同上 |
| R18 | 无需注册或登录：全局无账号 UI、无登录墙、无云端承诺 | final.html | 同上 |
| R26 | AI 不可用只影响需要它的入口：生成入口禁用并写明原因，导入/手动创建/阅读可达 | final.html + §5 边界行为 | 同上 |
| 验收标准 1 | 未登录、未配置 AI 的新安装可到首页、课程库、设置；空库明确给出导入与创建入口 | final.html（场景 empty） | requirements/desktop.md |
| 验收标准 2 | 一门课程入库后按名称可找到并打开；最近学习只指向最近实际学习的课程与任务，不虚构记录与进度 | final.html（场景 imported / create；无记录时隐藏最近学习区域） | requirements/desktop.md |
| 验收标准 3 | 关闭重开仍可用（数据层行为，UI 呈现上次位置与空/有记录两态） | §5 边界行为 | requirements/desktop.md |

> 说明：课程包完整性实现归 #3；学习页正文与正式进度归 #4；创作正文归 #8；AI 服务配置归 #2；环境授权执行归 #5。本稿只交付 #1 的外壳与入口，并在 §1 开发边界写清归属。

## 1. 定稿产物索引与基底声明

| 产物 | 路径 | 说明 |
|------|------|------|
| 定稿稿 | `design/mockups/final.html` | 发布后唯一交互入口，开发范围见 `design/dev-handoff.md` |
| 效果试看 | `design/mockups/branches/handbyhand-v2/home-fix3/preview.html` | 代码整合后的整页预览（D12 返工后的合并分支） |
| 交互低模 | `design/prototypes/desktop.html` + `desktop-supplement.md` | 交互方案确认时点的过程产物（不进定稿索引） |
| 方案对比页 | `design/mockups/tasks/1/index.html` + `manifest.json` | 交互低模之后的方向稿与模型对比历史 |
| 基底 | 项目版本 P1（已发布首页母版）；模块 `home/default` | 由 ux-merge 工作区 `handbyhand-v2` 从 P1 派生 |

**基底声明：**

| 项 | 值 |
|----|----|
| 基底来源 | `source: shared`（复用已发布模块）、工作区 `handbyhand-v2`、项目版本 P1 → 发布 P2、可改区域 `whole`、无额外复用模块 |
| 获取途径 | 新工作区 `handbyhand-v2` 以 P1 已发布页面派生分支 `home-fix3` 的 `proposal.html`，返工稿 `drafts/direction-rework1.html`；视觉语言沿用已选 E2（GLM-5.4），本次只改最近学习的显示规则 |
| 环境与上下文 | 单页工作区，整页宿主即本模块自身；跨页目标（学习工作台 #4、创作工作台 #8、AI 服务 #2）不在本工作区 |
| 设计范围 | `states`: empty / denied / imported / created / opening；`interactions`: import / deny / create / open；测试 empty / permission / imported / create。**最近学习卡只在 `recent` 记录存在时渲染**，稿内示例区域保持 `hidden` |
| 起稿核对 | 复用已发布模块（`source: shared`）后局部修改；按分支 preview 与引擎回放核对（4 场景 × 1440×900、390×844），结果见「自检报告」 |
| 已知差异 | ① 系统文件选择器、真实权限授权、本地数据持久化未在稿内复现（§5）；② CTO 已定 Electron + React + hash 路由（`/`、`/library`、`/settings`），稿内三视图用同一页切换仅作原型机制，DEV 按路由实现，视觉一致；③ CTO 的 `?import=1` 占位由本稿的导入权限弹窗替代为目标态，具体包处理与授权执行仍归 #3/#5；④ 启动时数据库损坏的 ErrorView 按 CTO 契约定义，本稿未演示（§5 记录，归 #1 的渲染层实现；CTO 文档正按设计审查意见返工，以最新契约与 D12 为准）；⑤ 数据目录文案改用 `appInfo.dataDir`（稿内显示 `%APPDATA%\HandByHand\data`）；⑥ **最近学习卡在稿内是隐藏的示例态**（D12：无真实记录不渲染），DEV 仅在 `recent` 非空时渲染，字段与文案见 §4/§5；⑦ 为保持引擎 DOM 证据稳定，稿内禁用 CSS 过渡动画，DEV 仍按 §3.3 实现时序 |

### DEV 开发边界

| 本任务编号 | 负责模块及行为 | 不改的部分及归属 | 依赖 | 验收条件 |
|---|---|---|---|---|
| #1 | `home/default`：桌面外壳与侧栏导航、首页（空态、最近学习（仅真实记录）、我的课程）、课程库列表与搜索筛选、设置页、导入检查/权限确认/拒绝流程、新建课程草稿创建、打开学习的过渡态；渲染层按 CTO 路由 `/`、`/library`、`/settings` 落地，顶栏窗口 ≥1024×700 | 学习页正文与正式进度（#4）；创作正文与草稿编辑（#8）；课程包结构、完整性与复制实现（#3）；AI 服务配置（#2）；环境启动/授权执行（#5）；检查与通关规则（#6） | 无（本工作区单模块） | 4 个场景（empty / permission / imported / create）在 1440×900 与 390×844 均可走通；真实窗口最小 1024×700 |

| 联动 ID | 触发任务 | 接收任务 | 数据与失败处理 | 状态负责人 | 联调负责人 | 验收路径 |
|---|---|---|---|---|---|---|
| —（本工作区未声明跨页 link） | — | — | 见下「跨任务入口约定」 | — | — | — |

**跨任务入口约定（本任务只交付入口，不宣称目标页已完成；后续工作区按新的 ux-plan 声明 link）：**

| 入口 | 触发 | 目标/归属 | 数据与失败处理 | 状态负责人 | 联调负责人 |
|---|---|---|---|---|---|
| 开始学习（`#start-agent`、课程卡「开始学习」） | #1 | 学习工作台（#4） | 必传课程 ID；任务为空时从首项开始；课程缺失时留在首页并提示（CTO `studyPath(courseId, taskId?)`） | #4 | #1 |
| 最近学习「继续学习」（`#continue`，仅渲染于 `recent` 非空时） | #1 | 学习工作台（#4） | 必传 `recent.courseId` 与 `recent.taskId`；数据仅由 #4 `recent.record` 写入，导入/试学/新建不得调用 | #4 | #1 |
| 「查看全部课程」→ 课程库视图 | #1 | #1（页内视图） | 无跨任务数据 | #1 | #1 |
| 新建课程后进入创作 | #1 | 创作工作台（#8） | 草稿 ID 必填；创建失败不清空首页 | #8 | #1 |
| 导入课程包的文件读取与复制 | #1（入口/权限确认 UI） | 课程包与课程管理（#3） | 课程包必填；损坏包不入库并给出原因；无权授权时不得执行 | #3 | #3 |
| AI 生成入口禁用态 | #1 | AI 服务管理（#2） | 未配置时只禁用该入口并写明原因 | #2 | #1 |

## 2. 设计系统登记

> 本次为项目首建，以下为**新增**键（完整视觉值在 `final.html` 内可 inspect）。深色主题为同一 Semantic 键的另一取值。

| Token 键 | 层级 | 值（浅色 / 深色） | 用途 | 变更类型 + 原因 |
|---|---|---|---|---|
| `color.bg` | Semantic | #F4F5F7 / #141619 | 应用底色 | 新增：近白底、安静 |
| `color.surface` | Semantic | #FFFFFF / #1C1F24 | 卡片与侧栏 | 新增：纯白分层 |
| `color.surface-2` | Semantic | #F5F6F8 / #23272D | 次级填充、输入底 | 新增 |
| `color.surface-3` | Semantic | #ECEEF2 / #2B3037 | 按下/选中底色 | 新增 |
| `color.line` | Semantic | #E4E6EB / #2C3138 | 控件描边 | 新增 |
| `color.line-strong` | Semantic | #D2D6DD / #3B414A | hover 描边 | 新增 |
| `color.hairline` | Semantic | rgba(22,30,46,.10) / rgba(255,255,255,.085) | 发丝分隔线 | 新增：替代重边框 |
| `color.ink` | Semantic | #1B1F26 / #EEF0F3 | 正文与标题 | 新增 |
| `color.ink-2` | Semantic | #4F5563 / #AAB0BA | 次要文字 | 新增 |
| `color.ink-3` | Semantic | #6A7080 / #8B919C | 辅助/说明 | 新增（已按 4.5:1 校正） |
| `color.accent` | Semantic | #2F5FC4 / #6F9BEA | 品牌强调、链接、焦点 | 新增 |
| `color.accent-deep` | Semantic | #22499F / #9BBCF2 | 强调文字/按下 | 新增 |
| `color.accent-soft` | Semantic | #EBF0FA / #1F2B41 | 选中导航底 | 新增 |
| `color.accent-fill` | Semantic | #2F5FC4 / #3568D4 | 主按钮底 | 新增（白字 5.91:1） |
| `color.danger` / `danger-soft` | Semantic | #B4332F / #F08A85；#FBEEEE / #3A2426 | 拒绝与错误 | 新增 |
| `color.ok` / `ok-soft` | Semantic | #1F6F4A / #6FC49A；#E9F4EE / #1E3229 | 本地就绪、已保存 | 新增 |
| `color.warn-ink` / `warn-soft` | Semantic | #7A5512 / #E3BB5E；#FAF3E3 / #3A3018 | 未开始/提示 | 新增 |
| `radius.xl / md / sm / xs` | Component | 22 / 16 / 12 / 8 px | 卡片、弹窗、控件 | 新增：大圆角克制层级 |
| `shadow.card / lift / pop` | Component | 双层极淡阴影（见稿） | 卡片 / 悬停 / 弹窗 | 新增 |
| `space.unit` | Semantic | 4px 基准（8/12/16/24/32/40） | 间距节奏 | 新增 |
| `font.family` | Semantic | Segoe UI Variable Text / PingFang SC / Microsoft YaHei UI / system-ui | 系统字体，离线可用 | 新增 |
| `motion.duration` / `motion.ease` | Semantic | 150ms；cubic-bezier(.2,.6,.2,1) | 悬停与状态过渡 | 新增 |
| `layout.sidebar` | Component | 248px（<900px 折叠为顶部横行） | 导航母版 | 新增 |

新增组件（同步登记到 `.rdd/design-system/components.md`）：应用外壳（侧栏 + 主区）、导航项、按钮（主/次/幽灵/禁用）、课程卡、最近学习卡、空态入口卡、导入/新建弹窗、权限请求块、内联提示、轻提示、打开过渡、设置分组、分段控件、搜索框、状态徽标。

## 3. 交互规格（图外参数）

### 3.1 状态组合矩阵（主按钮 / 导航项）

| 基础状态 \ 叠加状态 | hover | focus | active | disabled | loading |
|---|---|---|---|---|---|
| **default** | 底色转 `surface-2`、描边转 `line-strong`、150ms | 2px 品牌色外描边（offset 2px） | 主按钮统一压深 `accent-deep`，次按钮 `surface-3`，scale(.985) | — | 文字改为「正在…」并禁用、保留宽度避免跳动 |
| **disabled** | 无反馈（忽略） | 可 focus 但无视觉变化（保持禁用底色） | 无反馈（忽略） | — | 不并存 |
| **loading** | 保持 loading 底色 | 可 focus（无障碍） | 无反馈（忽略） | 不并存 | — |
| **selected**（导航当前页/筛选选中） | hover 不改变选中底色，仅描边加深 | focus 环叠加 | — | 当前项不可再点（`aria-current`） | 不并存 |

### 3.2 状态流转（导入课程包）

```
关闭 ──点「导入课程包」──▶ 校验中（import-running，无允许/拒绝）
                                │ 约 700ms
                                ▼
                          检查完成（课程摘要 + 权限请求）
                           ├─「拒绝」──▶ 首页内联提示 denied（未读取、未执行）──「重新导入」──▶ 校验中
                           ├─「取消/关闭」──▶ 关闭（不写入任何状态）
                           └─「允许并导入」──▶ 导入中 ──约 600ms──▶ 关闭 + 课程入库 + 轻提示（不写最近学习记录）
```

新建课程：`关闭 → 名称/目标 → 名称空 ⇒ 内联错误（保持弹窗）→ 有名称 ⇒ 关闭 + 草稿卡出现 + 轻提示`。
打开学习：`点课程卡「开始学习」（或最近学习的「继续学习」）→ 打开过渡（读取结构 ✓ 380ms → 恢复上次位置 ✓ 760ms → 可进入 1200ms；可取消）`。

最近学习：`recent !== null ⇒ 渲染最近学习卡（课程 + 上次任务 + 时间 + 继续学习）；recent === null ⇒ 整段隐藏`（D12；导入、试学、创建草稿均不写该记录）。

### 3.3 过渡动画（三要素）

| 场景 | 时长 | 缓动函数 | 变化属性 + 起止值 |
|------|------|---------|------------------|
| 按钮/导航/输入悬停 | 150ms | cubic-bezier(.2,.6,.2,1) | background-color、border-color、color、box-shadow、transform 起止同值即无过渡 |
| 弹窗出现 | 180ms | cubic-bezier(.2,.6,.2,1) | opacity 0→1；transform translateY(4px)→0 |
| 弹窗遮罩 | 160ms | 同上 | opacity 0→1 |
| 打开过渡层 | 180ms | 同上 | opacity 0→1；面板 translateY(8px)→0 |
| 轻提示 | 180ms | 同上 | opacity 0→1、translateY(6px)→0；2.6s 后反向 |
| 表单错误 | 120ms | 同上 | 高度 0→auto、opacity 0→1 |

> `prefers-reduced-motion: reduce` 下所有时长降为 0.001ms（保留终态）。

### 3.4 反馈机制

| 操作 | 反馈方式 |
|------|---------|
| 导入成功 | 弹窗关闭 + 课程库即时更新 + 轻提示「已导入《Agent 开发入门》」（2.6s，`role=status`）；不生成最近学习记录 |
| 导入被拒绝 | 首页 `role=alert` 内联提示，含「未读取、未执行」与「重新导入」；焦点移至提示内按钮 |
| 导入失败（损坏/中断） | 同一提示位显示原因与重试（由 #3 提供错误码；本稿只留位置与语气） |
| 新建成功 | 轻提示「已创建草稿《…》」；草稿卡出现在课程库；最近学习不出现 |
| 名称校验失败 | 字段下方内联错误（`role=alert`），焦点回到名称输入，已填内容保留 |
| 打开学习 | 全屏过渡层显示「读取课程结构 / 恢复上次位置」；可取消返回首页 |
| 打开文件夹 | 轻提示「已打开本地数据文件夹」 |
| 复制失败/权限不足（数据层） | 内联错误（不弹窗），写明缺项与下一步 |

### 3.5 用户流程（跨步）

```
首次打开（无课程）
  └─ 空态：导入课程包 / 手动创建 / AI 生成（未配置则禁用并写明原因）
      ├─ 导入 → 校验 → 权限请求
      │    ├─ 拒绝 → 说明「未读取、未执行」→ 可重新导入
      │    └─ 允许 → 导入中 → 课程库（课程卡显示「开始学习」；不生成最近学习记录）
      ├─ 手动创建 → 名称/目标 → 草稿卡（不生成最近学习记录）
      └─ 设置 → 本地数据位置 / 学习记录 / 主题 / 关于
最近学习：仅在 #4 写入真实记录后出现（显示最近实际学习的课程 / 任务 / 时间），「继续学习」→ 打开过渡 →（学习工作台 #4 承接）
无记录时：首页不渲染最近学习区域；从课程卡「开始学习」进入打开过渡
```

## 4. 文案口径

**产品语气**：平静、口语、用「你」；不用感叹号；技术词转白话（「课程包」「章节」「任务」「学习记录」「最近学习」）。

| 场景 | 文案（逐字） | 规则 |
|------|-------------|------|
| 主操作按钮 | 导入课程包 / 新建课程 / 允许并导入 / 创建课程 | 动词开头，≤4 字为主 |
| 空态标题 | 从一门课开始 | 说明空原因 + 引导 |
| 空态说明 | 导入作者分享的课程包，或自己动手创建一门课。课程、练习和进度都保存在本机，不需要注册。 | 说明本地优先与无需账号 |
| 首页区块标题 | 最近学习 | **仅当 `recent` 存在时渲染**，指向最近实际学习的课程与任务；无记录时整段隐藏（D12） |
| 最近学习位置 | 上次学到 第 2 章 · 任务 3「配置模型」 | 来自 `recent.taskTitle` / 章节；不出现「尚未开始」等伪记录 |
| 最近学习时间 | 今天 14:32 | 来自 `recent.studiedAt`，按本机时区显示 |
| 最近学习操作 | 继续学习 | 进入 `studyPath(recent.courseId, recent.taskId)` |
| 无学习记录时 | （不渲染最近学习区域） | 导入、试学、创建草稿均不得生成/改写最近学习记录 |
| 成功反馈 | 已导入《Agent 开发入门》 / 已创建草稿《我的第一门课》 | 操作 + 成功，带课程名 |
| 拒绝授权 | 导入已取消。你拒绝了这门课程的权限请求，课程内容没有被读取，也没有执行任何操作。 | 不指责用户，写明未发生什么 |
| 课程库状态徽标 | 尚未开始 | 课程未开始学习的状态徽标；只描述课程状态，不作为最近学习记录 |
| 禁用说明 | 未配置 AI 服务（AI 生成入口） | 说明原因，不误导 |
| 危险操作确认 | 无破坏性危险操作；拒绝为非破坏性 | — |

**禁用表达**：不用「您」；不用感叹号；不承诺「云端同步 / 账号 / 市场」；不出现「AI 评分 / 等级」。

## 5. 极端与边界行为

| 场景 | 行为定义 |
|------|---------|
| 空数据 | 首页显示空态「从一门课开始」；最近学习整段不出现；课程库显示空态说明与筛选无结果文案 |
| 课程库非空、无学习记录 | **不渲染最近学习区域**（D12）；课程卡显示「开始学习」；导入、新建、试学均不生成最近学习记录 |
| 最近学习指向的课程被移除 | 记录随课程库级联清空；最近学习区域回到隐藏（不以其他课程回退，不虚构记录） |
| 课程极多（100+） | 课程库滚动承载；搜索即时过滤标题；超过 200 门建议虚拟滚动（DEV 决策，本稿不承诺） |
| 文字极长 | 课程标题 `overflow-wrap:anywhere` 换行；轻提示单行省略；路径与文件名可断行 |
| 无封面 | 统一几何封面（内联 SVG + 渐变），不出现破图 |
| 加载中 | 导入校验/复制显示 spinner + 文案；打开过渡显示分步勾选；不整页闪烁 |
| 关闭重开 | UI 侧无「加载中假进度」；有记录时最近学习显示上次位置与任务，无记录时整段隐藏 |
| 启动存储失败 | 按 CTO 契约显示 ErrorView：错误说明 + 数据目录路径 + 「打开目录」「退出」；不自动重建、不丢原文件。本稿未演示（需损坏数据库才可触发），归 #1 渲染层按 CTO 契约实现 |
| 窗口尺寸 | 桌面最小 1024×700（CTO 约束）；390px 仅用于响应式回归与未来窄窗，不作为产品承诺 |
| 浅色/深色 | 两套 Semantic 取值；不使用纯黑纯白对比；深色下封面、侧栏、弹层层级仍清晰 |
| 窗口变窄 | <900px 侧栏折叠为顶部横行；内容单列；弹窗宽度 `min(560px, 100vw-32px)` |

## 6. 可访问性补验

**对比度验证表**（Semantic 层文字/背景组合；正文 ≥4.5:1，大文字 ≥3:1）：

| 文字 Token | 背景 Token | 对比度 | 达标 | 备注 |
|------------|-----------|--------|------|------|
| ink #1B1F26 | surface #FFFFFF | 16.53:1 | ✅ | 正文/标题 |
| ink-2 #4F5563 | surface #FFFFFF | 7.47:1 | ✅ | 次要说明 |
| ink-3 #6A7080 | surface #FFFFFF | 4.95:1 | ✅ | 辅助文字 12px |
| ink-3 #6A7080 | bg #F4F5F7 | 4.54:1 | ✅ | 侧栏说明 |
| 白 #FFFFFF | accent-fill #2F5FC4 | 5.91:1 | ✅ | 主按钮文字 |
| accent #2F5FC4 | surface #FFFFFF | 5.91:1 | ✅ | 链接 |
| accent-deep #22499F | accent-soft #EBF0FA | 7.29:1 | ✅ | 当前导航项 |
| danger #B4332F | danger-soft #FBEEEE | 5.37:1 | ✅ | 拒绝提示 |
| ok #1F6F4A | ok-soft #E9F4EE | 5.43:1 | ✅ | 本地就绪 |
| warn-ink #7A5512 | warn-soft #FAF3E3 | 6.06:1 | ✅ | 未开始提示 |
| 深色 ink #EEF0F3 | surface #1C1F24 | 14.47:1 | ✅ | 深色正文 |
| 深色 ink-2 #AAB0BA | surface #1C1F24 | 7.58:1 | ✅ | 深色次要 |
| 深色 ink-3 #8B919C | bg #141619 | 5.72:1 | ✅ | 深色辅助 |
| 白 #FFFFFF | accent-fill #3568D4 | 5.14:1 | ✅ | 深色主按钮 |
| 深色 accent #6F9BEA | surface #1C1F24 | 5.94:1 | ✅ | 深色链接 |
| 深色 danger #F08A85 | danger-soft #3A2426 | 5.94:1 | ✅ | 深色拒绝 |
| 深色 ok #6FC49A | ok-soft #1E3229 | 6.5:1 | ✅ | 深色就绪 |
| 深色 warn #E3BB5E | warn-soft #3A3018 | 7.14:1 | ✅ | 深色提示 |

其他硬项：所有可交互元素有 `:focus-visible` 2px 环；状态不只靠颜色（拒绝有图标 + 文案，未开始有文字徽标）；桌面交互目标：按钮高 40px、图标按钮 32px、筛选 chip ≥32px；`prefers-reduced-motion` 降级；标题层级 h1→h2→h3 不跳级；弹窗为原生 `<dialog>`（焦点圈定与 Esc 关闭由浏览器提供）。

## 触发判定（排版决策门）

- 触发判定：结构级（整页改版：在已发布首页母版上返工最近学习规则，导航母版与首页/课程库/设置区块划分不变）

## 7. 设计决策记录

| 决策 | 选项 | 选择 | 理由 |
|------|------|------|------|
| 主导面判定 | 交互优先 / 布局优先 / 混合 | 混合（交互 → 布局 → 视觉） | 既建立整页外壳与区块划分，也定义导入/权限/最近学习的状态与反馈；用户确认按此顺序推进 |
| 交互方案交付形态 | 可点低模 / 流程图 / 文本 | 可点低模（1 份）+ 精简补充 | 有界面且路径明确，默认形态；无改变路径/步骤数的结构分歧，不出第二份 |
| 排版方案（结构级） | 左侧导航 / 其他 | 左侧固定导航 248px + 右侧单列内容区（单方案确认） | 用户显式排版决策（账本 D10 触发判定 / D11 排版决策）；后续只换视觉语言不改区块结构 |
| 视觉方向（第一轮） | A 信息优先 / B 任务优先 / C 体验优先 | 未选，用户改述偏好 | 用户要「轻松可爱（多邻国）或简洁清爽（苹果/MIUI）」；A/B/C 作为历史方案留在 tasks/1/ |
| 视觉方向（第二轮） | D 轻松可爱 / E 简洁清爽 | 未选，用户要求在同方向上比模型 | 用户原话「在简洁清爽这个方向上派遣不同的模型试试，我想要高级感、精致感」 |
| 视觉定稿（模型对比） | E1 Claude / E2 GLM / E3 DeepSeek | **E2 · GLM-5.4** | 用户选定；同方向简报逐字一致，三模型分别产出（E3 实际由 DeepSeek-V4-Pro 产出，MiniMax/Qwen 路由本轮未产出，已在 manifest `comparison.note` 留痕） |
| 设计 skill 策略 | 保持关闭 / 并开启 / 暂不初始化 | 申请并开启，安装失败回落关闭 | 用户选择「初始化 · 并开启」，但安装脚本因 GitHub 不可达四个 skill 全部失败（未写 policy.json）；按契约视同 off 继续、不重试，规则门状态 `skipped: uninitialized` |
| UX 计划范围 | 原 3 模块 / 收窄单模块 | 收窄为 `home/default` | 原 ux-plan 含 #4/#8 模块，但本 run 未派 UX 角色（引擎 init 校验要求模块归属当前 UX 任务），不收窄无法提交发布；#4/#8 的 UX 需在新工作区另立计划。已在回报中告知 Planner |
| 开发边界 | 本任务独占 / 跨任务 | 本任务只交外壳与入口 | 课程包处理 #3、学习页 #4、创作 #8、AI 服务 #2、环境 #5 均未被本稿实现；跨任务入口按 §1 表格对接 |
| CTO 并行方向 | 等待 / 先行 | 先行，收尾复核并按 D12 对齐 | CTO 节点（n3）与本节点并行；`design/desktop-cto.md` 已交付（Electron + React + hash 路由、SQLite、`appInfo.dataDir`）。S1 设计审查判定 CTO 存储失败分支内部不一致、并且其「无记录不渲染最近区域」与本稿旧回退方案互斥，两稿均返工；本稿以 Planner D12 为准修改 |
| **D12 最近学习规则（返工）** | 无记录时回退最近导入课程 / 隐藏最近区域 | **隐藏**（与 CTO 及 D12 一致） | D12：最近学习与「继续学习」只反映 #4 写入的真实正式学习记录；导入课程、试学、创建草稿均不得生成或改写该记录；无记录时不渲染最近学习卡片，课程卡显示「开始学习」；有记录时继续入口指向最近实际学习的课程与任务 |
| 旧回退方案（已推翻） | 以最近导入课程填充「继续学习」并标「尚未开始」 | 不再采用 | 与 CTO 的「无记录不渲染任何最近区域」互斥，设计审查 S1 判 fail；D12 裁定隐藏。冻结的旧 ux-plan 测试（导入→`#recent`）随计划升级到新工作区 `handbyhand-v2`，改为断言 `#recent` 隐藏 |
| 设计审查 S1 返工 | 局部修补 / 新工作区 | 新工作区 `handbyhand-v2` | 计划（workspace / states / interactions / tests）需变更，按共享协议新开工作区并重新验收；旧工作区 P1 保留审计，新发布为 P2 |

## 视觉稿参考

- **定稿 mockup**：`design/mockups/final.html`
- **效果试看**：`design/mockups/branches/handbyhand-v2/home-fix3/preview.html`
- **技术方向**：[design/desktop-cto.md](desktop-cto.md)（Electron + React 壳层；本稿为渲染层视觉与交互）
- **交互低模**：`design/prototypes/desktop.html`（补充 `desktop-supplement.md`）
- **基底**：项目版本 P1（已发布首页母版）、模块 `home/default`、复用已发布模块后局部修改（`source: shared`）
- **方案对比**：`design/mockups/tasks/1/`（`index.html` + `manifest.json`）

> mockup 是主产物（可操作的页面）；本附件只补图外参数。稿无法展示的组合状态、动画时序、跨任务边界以本文档为准。

## 自检报告

| 维度 | 状态 | 备注 |
|------|------|------|
| 需求覆盖度 | ✅ | R01/R02/R17/R18/R26 与验收 1/2/3 均有对应；空库、导入、拒绝、新建、打开过渡可回放；最近学习卡仅在真实记录时渲染（稿内隐藏示例态，见已知缺口） |
| 稿可执行性 | ✅ | 参数可从 CSS 变量与计算样式读取；页面无评审说明、色板、标尺或调试开关 |
| 基底合规 | ✅ | `source: shared` 复用 P1 已发布首页母版；工作区 `handbyhand-v2`，仅改首页最近学习规则与课程卡开始学习入口 |
| 交互完整性 | ✅ | 组合矩阵、导入/新建/打开状态机、反馈与失败恢复齐备；D12 的「无记录隐藏最近区域」在测试中经 `hidden #recent` 断言 |
| 动画参数完整性 | ✅ | 过渡三要素齐全；reduced-motion 降级 |
| 文案口径完整性 | ✅ | 主操作/成功/拒绝/空态/禁用与最近学习记录文案逐字给出；无「您」与感叹号；无「尚未开始」伪记录 |
| 可访问性 | ✅ | Semantic 层组合已验证（含深色 18 组）；焦点环、目标尺寸、非纯色表达、标题层级 |
| 一致性 | ✅ | 同功能组件全稿一致；Token 与首建设计系统登记一致；与 CTO 的「无记录不渲染最近区域」及 D12 一致；CTO 存储失败分支正按设计审查返工，以最新契约为准 |
| 可用性 | ✅ | 核心操作 ≤2 次点击可达；主操作首屏可见；每个状态有返回路径；信息密度 ≤7 组块；交互优先验收面为核心任务可完成 + 关键状态/反馈/异常齐全（逐场景回放通过） |
| 交付物 | 待发布 | 路径格式与链接形态发布前自检通过；正式入口、索引与回执由发布后交接回报核验 |

发布前路径/链接自检：对比页与各单稿路径均为完整绝对路径 + 正斜杠，逐条核盘存在（发布后核验 final.html / final-index.json）。

已知缺口：
- 设计 skill 安装失败（网络），规则门本轮 `skipped`，无 on 态 sidecar；视觉合规靠人工自检与对比页人工核对。
- 启动时数据库损坏的 ErrorView 未在低模演示（需真实损坏数据才可触发）；已在 §5 记录表现与恢复，由 #1 渲染层按 CTO 契约实现，QA 可在真实运行验证。
- 最近学习卡在稿内为**隐藏示例态**：无真实记录时整段隐藏（D12），因此 final.html 不展示「有记录」的可见状态；DEV 按 §4/§5 的字段与文案在 `recent` 非空时渲染，QA 在实现期用 #4 写入的记录验证。
- 为保持引擎 DOM 证据稳定，稿内禁用了 CSS 过渡动画；DEV 仍按 §3.3 的时长/缓动实现。
- 导入权限弹窗为目标态；CTO 的 S1 计划为 `?import=1` 占位，DEV #1 可按目标态建 UI 外壳，包读取与授权执行仍由 #3/#5 接入。
- 可用性维度仅覆盖量化项；节奏感与操作流畅度仍需真实原型/可用性测试。

## 文档状态

- **文档状态**：active
- **前置设计文档**：无（本需求首份 UX 设计文档）

