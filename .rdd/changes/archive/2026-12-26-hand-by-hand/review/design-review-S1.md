# 设计汇聚审查 — 2026-12-26-hand-by-hand·S1

> 阶段：S1 · 首次启动与本地课程入口（任务 #1 桌面应用与本地工作台，CTO n3 / UX n4 / QA n5 并行）
> 审查者：`auditor-delegated`（独立上下文评审子代理，review_mode=subagent，模板 `rdd-engine/references/review-input-template.md`）
> 审查时间：2026-12-26T12:57:44Z
> 阶段汇编：`review/stage-design-S1.md`，版本 `9B8B571FBD994219048FEBC757DD7455E95C3D2BD3111D28F0DCDBECD339637C`（已核对 SHA-256 一致，原样填入 `design_digest`）
> 机读单源：[design-review-S1.json](design-review-S1.json)（引擎 `design-review -Action submit -Stage S1` 从此消费；本文件为人读镜像）
> 本轮为第 2 版复验：CTO 第 1 版判 fail（C1 存储失败分支断链、X1 继续学习回退互斥，D12 已裁定），本稿逐项复核返工落点。

## 审查摘要

**触发判据**：S1 在册任务 #1 已越过 DESIGN 且落盘 2 份设计产物；`bridge.json` 的 `review_excluded_roles` 为空，UX 文档在审查面内。沿阶段验收路径「新安装打开空库与设置；用已有本地课程记录重启，核对课程与最近学习入口」试走，并补走 V7 损坏库降级路径。

**变更地图机械缓存**（`bridge.json#design_maps`）：

| 文档 | 文件数（add/modify/delete） | parsed 一致 | warnings | invalid_lines | citation_deviations | section_seen |
|---|---|---|---|---|---|---|
| design/desktop-cto.md | 56 / 0 / 0 | ✅ 56/0/0 | 无（`DESIGN_MAP_INVALID` 无） | 无 | 无 | true |
| design/desktop-ux.md | — | — | 无 | 无 | 无 | false（UX 不承担地图义务，不判缺） |

全局 56 个文件，跨任务重叠 0 个；CTO 计数行 `[新增] 56 | [修改] 0 | [删除] 0` 与缓存一致；汇编变更地图表 56 行逐行可对。

**附件回查**：`design/desktop-cto-decisions.md`（18 条决策 + 回退记录「计数 48 → 56」）、`decisions.jsonl` D10/D11/D12、`design/ux-plan.json`（`workspace: handbyhand-v3`，`links: []`，4 条测试）、`design/base_merge_receipt.json`（P1 → P2，`handbyhand-v3`）、`design/mockups/final.html`（哈希 `3233…A7BE` 与汇编一致，srcdoc 内锚点齐全）、`design/dev-handoff.md`（哈希与回执 `handoff_sha256` 一致）。

**五查各维度 finding 数**：

| 维度 | blocking | advisory | 说明 |
|---|---|---|---|
| alignment | 0 | 0 | 验收 1/2/3 与边界（不虚构进度 / AI 只禁依赖入口 / 无登录 / 本地优先）两稿均有承接；CTO 壳层预留能力与主题 / 占用空间「待 PM 确认」均显式声明，无范围漂移 |
| change_map | 0 | 1 | 机械缓存干净；轻提示 / 内联提示组件无承载文件 |
| internal_consistency | 0 | 3 | 上一轮 C1 / C4 已消除；新增：占位页两文件未归步骤、`appHandlers` 签名与 `BootstrapError.stage` 文字不一致、UX 工作区引用停在 v2 |
| completeness | 0 | 3 | `useBootstrap` 共享形态与刷新触发点、C1 修复核心无自动化回归预期、课程卡徽标只定义一态 |
| cross_design | 0 | 2 | 上一轮 X1（D12 裁定）两稿已对齐；X2 / X3 仍有残余：S1 导入深度两稿文字不一致、final.html 卡片元素与 CTO 契约字段不对应 |
| **合计** | **0** | **9** | |

**全局裁定**：本文件不声明总裁定，由引擎按「pass ⇔ 全文档 verdict=pass 且全局（docs findings + summary.cross_design）零 blocking」推导；wake 形态下 `internal_consistency` / `cross_design` / `alignment` 的 blocking 计入 fail，`change_map` / `completeness` 的 blocking 降级 deferred。本稿全局 blocking 为 0，无 `requires_decision` 项。

**production 留痕**：mode=`subagent`，template=`rdd-engine/references/review-input-template.md`，reviewer=`auditor-delegated`。

**账本追加状态**：`.rdd/review-ledger.jsonl` 由引擎在 submit 裁定时自动追加，本审查不写账本、不写驳回记录、不改 design/、tests/、task.json、bridge.json、decisions.jsonl。

**回流建议**：本轮无 blocking；上一轮 `internal_consistency` / `cross_design` 各 1 条 blocking 已在返工中消除，同 dimension 累计 <3 次，无 reflux_suggestion。

## 逐文档结论

| 文档 | 结论 | blocking | advisory |
|---|---|---|---|
| design/desktop-cto.md | pass | 0 | 5 |
| design/desktop-ux.md | pass | 0 | 2 |

## 上一轮 finding 复核

| 上轮项 | 上轮严重度 | 本轮落点核对 | 结论 |
|---|---|---|---|
| C1 存储失败分支三处口径不一 | blocking | `bootstrapApp` 永不抛出 → `AppContext{db:null, bootstrapError}`（关键契约 4、变更地图行）；`registerIpcHandlers(ctx)` 两种模式无条件调用，`app.*` 永远真实、库依赖频道 `rejectAll → STORAGE_ERROR`（序列图、ipc.ts 片段、决策 12/13）；payload 经 `app.bootstrap()` 返回；`before-quit → ctx.db?.close()`；V7 全链路 + V10 13 方法逐一核对；变更地图行改为「永不抛出」 | ✅ 已消除（V7 试走闭环，见下） |
| X1 继续学习回退规则互斥 | blocking（D12） | CTO D12 判定表四行 + `resolveCoursePrimaryAction` / `resolveEffectiveRecent` 纯函数 + `useLearningRecordLookup` 扩展点 + `recent.record` 调用纪律表 + V9；UX §3.2 / §4 / §5 / final.html `#recent` 隐藏、ux-plan 测试改断言 `hidden #recent`、决策记录登记 D12 | ✅ 两稿一致 |
| C2 vitest / eslint 未入图 | advisory | `vitest.config.ts`、`eslint.config.js` 与依赖已补，计数 48 → 56 | ✅ |
| C3 ① 退出通道 ② 兜底错误码 ③ dataDir | advisory | `app.quit()`（契约 5 / 决策 6）；`UNKNOWN_ERROR` + `toIpcError()` 映射表（契约 6 / 决策 14）；`dataDir = <userData>\data` + `userDataDir`（契约 3 / 决策 15） | ✅ |
| C4 引用已收窄的 ux-plan link | advisory | 改引 UX 附件 §1「跨任务入口约定」表，如实记录 `links: []` | ✅ |
| X2 UX 目标态与 S1 深度 | advisory | CTO 新增「与 UX 目标态的衔接」表、`ImportDialog` 壳（决策 17 替代 `?import=1`）、`OpenCourseTransition` 壳、草稿卡登记 #8 接入点 | ⚠ CTO 侧已落实；UX 侧文字未同步，残余见 X1' |
| X3 设置页段清单 | advisory | S1 明确「本地数据」+「关于」，主题 / 占用空间 / 学习记录标目标态并给纳入后的契约方向 | ✅ |
| U1 UX 自检 ✅ 与已知缺口并存 | advisory | 已按 D12 修订，自检「一致性」改为「与 CTO 的『无记录不渲染』及 D12 一致；CTO 存储失败分支正按设计审查返工，以最新契约为准」 | ✅ |

## 五查明细

### design/desktop-cto.md

| # | 严重度 | 维度 | 发现 | 建议 |
|---|---|---|---|---|
| C1' | advisory | internal_consistency | `pages/study/StudyPage.tsx`、`pages/author/AuthorPage.tsx` 在变更地图与自检表登记，但 Step 1–7 无任何一步的「依赖和位置」列出它们：Step 4 动作只写「占位页 StudyPage、AuthorPage 挂上路由」而新增清单不含，Step 5 亦不含；Step 4 验证却要求「依次访问 `/study/任意`、`/author/new` 均渲染」。 | Step 4 新增清单补列两文件（与 `PagePlaceholder.tsx` 同步创建、复用其壳），或明确归入 Step 5 并把两条路由检查移到该步。 |
| C2' | advisory | internal_consistency | ① `ipc.ts` 片段 `appHandlers(ctx)` 未传仓储，而架构段与 Step 3 均称 `app.bootstrap` 「接收 / 注入」`LibraryRepository` 与 `RecentRepository`；② `BootstrapError` 接口无 `stage` 字段，Step 2 验证却以 `bootstrapError.stage='integrity'` 为判据（动作段写阶段标记进 message）。 | ① 统一为 `appHandlers(ctx, { library, recent })`，在 `ipc.ts` 先建仓储再分发，同步两处文字；② 接口增 `stage` 字段或改验证判据。 |
| C3' | advisory | change_map | UX §2 登记「轻提示」「内联提示」为组件，Step 4 ErrorView 与 Step 6 SettingsPage 都要求「成功轻提示 / 失败内联提示」，UX §3.3 给了时序，但 56 文件中无承载文件。缓存干净（56/56、无 `DESIGN_MAP_INVALID`）。 | 补列 `components/Toast.tsx`（或 `InlineNotice.tsx`）并重出计数；或在 ErrorView / SettingsPage 行备注内联实现。 |
| C4' | advisory | completeness | `useBootstrap` 共享形态未写明：地图行「启动时调用 `app.bootstrap()`」、流程图 Home / Lib 各自指向它、Step 4 App.tsx 顶层调用、自检「同一 useBootstrap 状态」、AppShell 还要读 `appInfo`。按普通 hook 实现会多次触发 bootstrap 且各持副本，`refresh()` 无法同步；S1 无 UI 写操作不致命，但 #3 register / #4 record / remove 接入后必须有刷新触发点。 | 写明为 Context 单例（App.tsx Provider），并在衔接表列 `refresh()` 触发点作为 #3/#4 接入义务。 |
| C5' | advisory | completeness | 上轮 C1 修复核心（`toIpcError()` 映射、`rejectAll`、`bootstrapApp` 永不 reject）仅靠 V7 / V10 手工 DevTools；5 个测试文件未覆盖 `errors.ts` / `ipc.ts` / `bootstrap.ts`，风险 13「频道集合漂移」无自动化回归预期。 | 补列 `errors.test.ts`（映射表逐行）与 `bootstrap.test.ts` 一条降级分支用例；V10 保留作端到端复核。 |

**CTO 实施性试走记录**：

- **验收 3「重启保留」路径**（V4）：`requestSingleInstanceLock` → `app.setName` → `bootstrapApp(userData)`：mkdir → `openDatabase`（WAL / foreign_keys / integrity_check）→ `migrate()` 读 `user_version=1` 跳过 → `{db}` → `registerIpcHandlers(ctx)` 注册 app.* + 三组仓储 handler → 窗口 `show:false` → renderer `App.tsx` 顶层 `useBootstrap()` → `app.bootstrap()` 并行 `library.list()` / `recent.get()` → `{status:'ready', library:[A,B], recent:{B,t3}}` → `HomePage`：`resolveEffectiveRecent` 保留 B → `RecentLearningCard(B/t3)`；A `resolveCoursePrimaryAction` → start → `studyPath(A)`，B → continue → `studyPath(B,t3)` → `OpenCourseTransition` 挂载 → `/study/B?task=t3` → StudyPage 占位 mounted → 卸载 → `before-quit → db.close()`。每步可定位文件、符号与验证（Step 2/3/5 验证、V3/V4），✅ 可指导 DEV。
- **V7「损坏不静默」路径**：垃圾字节 `app.db` → `integrity_check` 失败 → `bootstrapApp` 捕获（阶段 integrity）→ `{db:null, dataDir, bootstrapError}` → `registerIpcHandlers` 仍调用：`app.*` 四个真实，`rejectAll(DB_CHANNELS)` 九个 → renderer `app.bootstrap()` → `{status:'error', appInfo, library:[], recent:null, error:STORAGE_ERROR}` → `BootstrapGate` 渲染 `ErrorView`：白话 + `appInfo.dataDir` + 「打开目录」(`app.openDataDir`，不依赖 DB) + 「退出」(`app.quit`) → 进程退出，原文件未动。**闭环**，上轮断链已消除。
- **V10 降级契约**：`DesktopApi` 13 方法 = app 4 + library 4 + recent 3 + settings 2，与契约 5 逐一对应，无遗漏；`channels.ts` 单点定义 `DB_CHANNELS` 是漂移防护点（见 C5'）。
- **D12 判定表**四行与 Step 5 验证、V9、`course-primary-action.test.ts` 验证意图逐行对应；「陈旧 recent 视同 null」由 `resolveEffectiveRecent` 承接，`library.remove` 级联由外键 `ON DELETE CASCADE` + `PRAGMA foreign_keys=ON` 每连接设置保证。
- **决策记录 vs 正文**：18 条决策逐条能在正文找到落点（13 → 契约 4 / 序列图 / ipc.ts；14 → 契约 6；15 → 契约 3；16 → D12 表；17 → 衔接表 / 地图；18 → AppShell；12 → ipc.ts「唯一入口」）；回退记录「计数 48 → 56」与两版计数一致。

### design/desktop-ux.md

| # | 严重度 | 维度 | 发现 | 建议 |
|---|---|---|---|---|
| U1' | advisory | internal_consistency | 正文 8 处写工作区 `handbyhand-v2` / 分支 `home-fix3` / 返工稿 `direction-rework1` / 效果试看 `…/handbyhand-v2/home-fix3/preview.html`（§1 产物索引、基底声明、§7 决策记录、视觉稿参考、自检），但 `ux-plan.json` 与 `base_merge_receipt.json` 均为 `handbyhand-v3`，实际发布分支 `handbyhand-v3/home-fix4`（`direction-rework2`）。两代返工稿逐行一致（diff 为空）、final.html 哈希一致，视觉无影响，但审计链路指向上一代工作区。 | 把工作区 / 分支引用改为 `handbyhand-v3` / `home-fix4` / `direction-rework2`，或注明「v2 → v3 仅重新发布，内容未变」。 |
| U2' | advisory | completeness | 课程卡状态徽标只定义「尚未开始」一态；有学习记录时徽标文案与是否显示未定义，而 D12 与 §3.2 规定此时显示「继续学习」。final.html 以「尚未开始」徽标配「开始学习」按钮，#4 写入记录后 DEV 无文案可依。 | §4 补「有学习记录 → 徽标文案（或隐藏）」规则，或声明 S1 仅渲染该态、有记录态随 #4 接入补定。 |

UX 按交互与定稿交付要求审查：需求覆盖映射（R01/R02/R17/R18/R26 + 验收 1/2/3）、状态组合矩阵、导入 / 新建 / 打开状态机、过渡三要素（含 reduced-motion）、反馈机制、文案口径（逐字）、边界行为、对比度表（浅深各组合）均齐备；`acceptance_ref` 锚定 `requirements/desktop.md` 验收 1/2/3 与 CTO 一致；§1「跨任务入口约定」表写清触发方 / 接收方 / 状态负责人 / 联调负责人，CTO 已改引该表；D12 在 §3.2 / §4 / §5 / 决策记录 / ux-plan 测试五处一致落地。不因无变更地图判缺。

## 跨设计专节

| # | 严重度 | 涉及文档 | 发现 | 建议 |
|---|---|---|---|---|
| X1' | advisory | desktop-cto.md, desktop-ux.md | 导入 / 新建 / 打开过渡的 S1 深度两稿文字仍不一致。CTO 衔接表规定 S1 `ImportDialog` 固定 `status:'unavailable'`、`/author/new` 仅占位、`OpenCourseTransition` 立即完成（决策 17 替代 `?import=1`）；UX「已知缺口」仍写「CTO 的 S1 计划为 `?import=1` 占位，DEV #1 可按目标态建 UI 外壳」（引用已被替代的 CTO 第 1 版）；`dev-handoff.md`（DEV 直读）#1 验收含「拒绝授权时导入不执行并说明原因；导入成功后课程进入课程库并显示开始学习」、状态列 denied / imported / created / opening；冻结 ux-plan 测试 `permission` / `create` / `recent` 在 CTO S1 形态下无法走通。架构约定「未交付入口仅检查可辨识性」与 QA TC-003 站 CTO 侧，CTO 衔接表已给出唯一 S1 答案，故不判互斥；但 DEV 直读的两份文档对同一组件给出不同 S1 深度。 | UX 修订已知缺口该条并改引 CTO 衔接表；在附件 §1 与 dev-handoff 标注各状态 S1 取舍（S1 = empty + 入口可辨识；denied / imported 归 #3，created 归 #8，opening 归 #4）；PM 确认后在交接注明 ux-plan 三条测试 S1 口径仅作目标态参考。 |
| X2' | advisory | desktop-cto.md, desktop-ux.md | final.html 卡片元素与 CTO 契约不对应：最近学习卡示例含「第 2 章」章节序号与进度条「已完成 13 / 32 个任务」，UX §4 写「来自 recent.taskTitle / 章节」，但 `RecentLearning` 无章节与进度字段，V3 明确「进度字段不出现在卡片」；课程卡「尚未开始」徽标 UX 有文案，CTO `CourseListItem` 未列、`LibraryEntry` 无状态字段。S1 最近卡隐藏、徽标可由 `hasLearningRecord` 推出，故不阻断；#4 接入时将成为契约缺口。 | CTO 在 `RecentLearningCard` / `CourseListItem` 行写明 S1 渲染字段清单（以契约为准）；若需章节 / 进度，登记为 #4 对 `RecentLearning` 的扩展点；UX §4 徽标行补「有记录」态规则。 |

**协同缺口核对**（沿验收路径追踪接口提供与使用，含无文件重叠的跨模块调用）：

- `library.register` / `library.remove` ← #3 调用：提供方契约齐备（输入输出例、`LIBRARY_COURSE_EXISTS`、级联说明、目录删除归 #3），S1 内无调用方属预期；`ImportBackend` 注入点已定义。
- `recent.record` ← #4 唯一写入方：调用纪律表四行明确禁止 #3 / #8 / #9 调用，与架构约定「试学不参与最近学习」一致；`studyPath()` 为唯一入口构造器。
- `features.ai` ← #2 置位：S1 默认 `false`，唯一消费点 `EmptyLibrary`，`setFeature` 调用点已指定。
- 错误态 IPC 提供（#1 main）↔ ErrorView 使用（#1 renderer）：两种模式 13 方法全覆盖，✅ 闭环（上轮缺失）。
- 继续学习入口数据来源（UX recent 非空才渲染）↔ HomePage 判定（CTO D12 表）：✅ 一致（上轮冲突，D12 裁定）。
- 导入弹窗 S1 形态（CTO unavailable ↔ UX 目标态外壳 / dev-handoff 全状态）：文字不一致，见 X1'。
- 最近学习卡 / 课程卡字段（final.html ↔ `RecentLearning` / `LibraryEntry`）：不对应，见 X2'。
- 目录布局：`bootstrapApp` 预建 `data/ courses/ projects/ logs/`，架构图标注 `courses/` 归 #3、`projects/` 归 #5，「数据目录边界」已列入 #1 壳层能力，属显式声明的跨模块契约。
- 两稿无文件重叠（CTO 写 design/ 与 56 个源文件，UX 写 design/mockups/），`links: []`，联动以 UX 附件表为准。

## 开发顺序建议（`summary.implementation_advice` 摘要）

- **必须串行**：Step 1 骨架 → Step 2 数据层 / 启动 → Step 3 IPC / preload → Step 4 外壳 / 路由 / 启动门（每步依赖前步文件、类型与验证）。StudyPage / AuthorPage 建议随 Step 4 创建（见 C1'）。
- **可并行**：Step 5 首页 / 课程库 / 最近学习 / 导入壳 ∥ Step 6 设置页（均只依赖 Step 4）；Step 5 内先写纯函数与测试再写 HomePage。UX token 在 Step 4 随 `global.css` 落地，组件样式在 Step 5/6 填充；卡片字段以 CTO 契约为准（见 X2'）。
- **最后**：Step 7 打包，V1 / V4 / V7 在真实安装包执行。
- **开工前**：本稿无 blocking；C2' 两处签名 / 判据建议 CTO 在 Step 2/3 开工前一句话定稿。
- **共享文件**：`schemas/channels/api/errors.ts`、`routes.ts`、`App.tsx`、`electron-builder.yml`、根 `package.json` 由 #1 首建，后续任务以 [修改] 声明；`migrations/v1.ts` 冻结。S1 仅任务 #1，无文件重叠，不构成批次依赖。
- 本建议不改变调度，批次由 PM 在 submit 时另传。

## PM 附注（仅供 PM，勿转发开发角色）

- QA TC-003「空状态同时提供『导入』与『创建』两个**可用**入口」：按 CTO S1 形态，导入入口打开的是「由 #3 交付」弹窗、新建入口到 `/author/new` 占位页，属「可辨识」而非「可完成」；与 X1' 同源，提请 QA 自行决定 S1 用例口径。
- QA TC-010 / TC-020「使一门课程入库」在 S1 只能经 DevTools 调 `library.register`（#3 未交付）；CTO Step 3 验证已给出该路径，QA 可复用。
- UX 冻结 ux-plan 测试 `permission` / `create` / `recent` 为目标态口径（X1'），建议 PM 在 S1 交接中注明其不作 DEV 验收门，避免 IMPL 期争议。
- CTO 风险 11：S1 `hasLearningRecord` 只识别单指针，仅最近一门课显示「继续学习」；#4 设计须按 `useLearningRecordLookup` 扩展点替换，并在此时补 U2' 徽标有记录态与 X2' 卡片字段。
- CTO 风险 12：`RecentAreaEmpty` 空态 / 隐藏待 UX 择一；UX §3.2 / §5 已选「整段隐藏」，CTO 默认 `return null` 与之一致，可视为已收口。
