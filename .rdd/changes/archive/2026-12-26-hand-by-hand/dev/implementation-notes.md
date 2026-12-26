# 实现说明 · #1 桌面应用与本地工作台

- 归档：`.rdd/changes/archive/2026-12-26-hand-by-hand`
- 节点 / 角色：`n33` / DEV，认领 `09dc945017804690b75fd099ffb2e718`，派发 `1441ca4fe4cf4945b84a9e446feeaac2`
- 需求：`requirements/desktop.md`（R01、R02、R17、R18、R26；验收标准 1/2/3）
- 设计：`design/desktop-cto.md`（架构与实施）、`design/desktop-ux.md`（视觉/交互）、`design/mockups/final.html`（定稿）
- 裁定：D11（左侧导航母版 + 三路由）、D12（最近学习只反映真实正式学习记录）

## 1. 交付范围

按 CTO 的 Step 1–6 落地 Windows 桌面工作台；Step 7 的安装包产物不在本机可验证范围（见 §6 缺口）。

| 能力 | 落地位置 |
|---|---|
| 工程骨架、双 tsconfig、vitest、eslint、electron-builder 配置 | 根 `package.json`、`pnpm-workspace.yaml`、`apps/desktop/{package.json,electron.vite.config.ts,vitest.config.ts,tsconfig*.json,eslint.config.mjs,electron-builder.yml}` |
| 启动序列（建目录 → 打开 SQLite → 完整性检查 → 迁移，永不抛出） | `src/main/{index.ts,bootstrap.ts,database.ts}`、`src/main/migrations/{v1.ts,index.ts}` |
| IPC 单一注册入口 + 降级模式（库依赖频道统一拒绝 `STORAGE_ERROR`） | `src/main/ipc.ts`、`src/main/handler.ts` |
| 课程库 / 最近学习 / 设置 / 应用信息四个模块 | `src/main/modules/{library,recent,settings,app}.ts` |
| 契约（zod / 错误码 / 频道 / DesktopApi） | `src/shared/{schemas.ts,errors.ts,channels.ts,api.ts}` |
| contextBridge 唯一注入点 + 结果解包 | `src/preload/index.ts` |
| 导航母版、三路由、启动门、错误页 | `src/renderer/src/{App.tsx,routes.ts,shell/AppShell.tsx,components/ErrorView.tsx}` |
| 首页（空态/最近学习/我的课程）、课程库（搜索）、设置 | `src/renderer/src/pages/{HomePage,LibraryPage,SettingsPage}.tsx` |
| D12 判定纯函数 + 记录查询扩展点 | `src/renderer/src/lib/course-primary-action.ts`、`hooks/useLearningRecordLookup.ts`、`components/RecentAreaEmpty.tsx` |
| 学习页 / 创作页占位与打开过渡 | `src/renderer/src/pages/{study/StudyPage,author/AuthorPage}.tsx`、`components/OpenCourseTransition.tsx` |
| 导入弹窗壳（含 `ImportBackend` 注入点） | `src/renderer/src/components/ImportDialog.tsx` |
| 测试绑定（驱动真实应用） | `tests/desktop/bindings/app.mjs` |
| 单元测试入口（测试中心注册） | `tests/unit/run-unit.mjs` |

## 2. 关键行为

1. **启动**：`app.setName('HandByHand')` → userData 覆盖（`HBB_USER_DATA`，测试隔离用）→ 单实例锁 → `bootstrapApp`
   建 `data/courses/projects/logs` 目录 → 打开 `data/app.db`（`foreign_keys=ON` → 完整性检查 → `journal_mode=WAL` → 迁移）→
   注册全部 IPC → 建窗口（1280×800，min 1024×700，`show:false` + ready-to-show）。任一步失败：`db=null`、`bootstrapError` 携带阶段说明，
   `app.*` 仍可用，库依赖频道返回 `STORAGE_ERROR`，界面显示 ErrorView（数据目录路径 + 打开目录 + 退出），不重建不删文件。
2. **库与最近学习**：`library` 表主键 `course_id`；`recent_learning` 单行（`id=1`）且外键 `ON DELETE CASCADE`；
   `recent.record` 先校验结构再校验课程在库，失败不覆盖旧指针。
3. **D12 渲染判定**：`resolveEffectiveRecent`（记录指向的课程不在库 → 视同无记录，不回退到其他课程）+
   `resolveCoursePrimaryAction`（有记录课程「继续学习」→ `studyPath(courseId, taskId)`，其余「开始学习」→ `studyPath(courseId)`）；
   `recent === null` 时 `RecentAreaEmpty` 返回 `null`，首页不渲染最近学习区域。导入、试学、创建草稿均无写入最近学习的代码路径。
4. **R26**：`features.ai` 初值 `false`，只禁用首页/空态的「AI 生成」入口并显示「未配置 AI 服务」；导航、课程库、设置、
   `/author/new` 不依赖该值。
5. **路由**：hash 路由（`/`、`/library`、`/settings`、`/study/:courseId?task=`、`/author/new`、`/author/:draftId`），未知路径回 `/`；
   `routes.ts` 只组装 router，路径构造器在 `lib/app-paths.ts`（避免模块循环依赖）。

## 3. 与设计/定稿稿的差异（均为范围裁剪或实现约束，已核对）

| 项 | 设计/定稿 | 实际 | 理由 |
|---|---|---|---|
| 导入弹窗 | UX 定稿稿展示「校验中 → 权限 → 允许/拒绝 → 入库」 | 弹窗壳 + `ImportBackend` 注入点；默认后端返回「不可用（课程包读取由课程包模块提供）」 | CTO「与 UX 目标态的衔接」表：S1 为 `status:'unavailable'`，包读取/授权执行归 #3/#5；`onDenied`/`onImported` 已接好，注入后端即获得拒绝态与成功态 |
| 新建课程 | UX 定稿稿有名称/目标弹窗与草稿卡 | 「新建课程」直达 `/author/new` 占位页 | CTO：草稿表由 #8 迁移新增，`#1` 不持有草稿；`/author/new` 占位可辨识（`data-testid="author-page"`） |
| 课程库筛选 chips | 定稿稿「全部/未开始/草稿」 | 只保留搜索框 | 「未开始/草稿」依赖 #4 进度与 #8 草稿数据，S1 无真实数据时不做伪筛选；CTO Step 5 只要求搜索 |
| 设置页 | 定稿稿含外观/占用空间/学习记录 | 本地数据 + 关于 | CTO X3：主题、占用空间、学习记录段未纳入 S1 |
| 打开过渡文案 | 定稿稿分步计时 380/760/1200ms | 160/320/460ms 三拍后跳转 | S1 无真实加载步骤，保持可取消与两步勾选；壳与回调留给 #4 替换 |
| Electron 版本 | 「当前稳定大版本 + React 19」 | Electron 28.3.3（本机缓存且 ABI 119 有 better-sqlite3 官方预编译）、React 19 | 本机无 C++ 工具链，新 Electron 大版本需重新编译原生模块；版本锁在 `package.json`，升级路径见 §6 |
| 安装包 | Step 7 electron-builder | `electron-builder.yml` 已按设计写好，未实跑打包 | 依赖下载 `app-builder-bin` 在本机网络超时；不影响运行行为与验收 |

## 4. 环境与复现

```powershell
pnpm install        # 装依赖；postinstall 放置 better-sqlite3 的 Electron ABI 预编译产物
pnpm typecheck      # tsc 双 project
pnpm lint           # eslint
pnpm test           # vitest（经 apps/desktop/scripts/run-vitest.mjs 跑在 Electron 自带 Node 上）
pnpm build          # electron-vite 构建 out/main、out/preload、out/renderer
```

- **为什么单测跑在 Electron 的 Node 上**：`better-sqlite3` 原生模块按 Electron ABI 119 预编译，宿主 Node 24（ABI 137）加载会报
  `NODE_MODULE_VERSION` 不匹配；用 `ELECTRON_RUN_AS_NODE=1` 让 vitest 使用同一 ABI（见 `apps/desktop/scripts/run-vitest.mjs`）。
- **原生模块来源**：本机无 VC++ 工具链且 `prebuild-install` 在 Node 目标下找不到产物，`scripts/prepare-native.mjs` 从官方
  Release（含 npmmirror 镜像回退）取 `better-sqlite3-v11.3.0-electron-v119-win32-x64.tar.gz` 解包到 `build/Release`。
  可用 `HBB_NATIVE_PREBUILD_URL` 指定内网镜像；重复执行幂等。
- 手动启动：`apps/desktop/node_modules/electron/dist/electron.exe apps/desktop`。
- 测试环境变量：`HBB_USER_DATA`（隔离 profile）、`HBB_HIDDEN=1`（不弹窗）、`HBB_DEBUG_PORT`（CDP 端口）。

## 5. 验证记录

| 检查 | 命令 | 结果 |
|---|---|---|
| 类型检查 | `apps/desktop/node_modules/.bin/tsc.cmd -p tsconfig.node.json --noEmit` 与 `tsconfig.web.json` | 均为 0 错误 |
| Lint | `apps/desktop/node_modules/.bin/eslint.cmd .` | 0 错误 0 警告 |
| 构建 | `apps/desktop/node_modules/.bin/electron-vite.cmd build` | 成功：`out/main/index.js`、`out/preload/index.js`、`out/renderer/*` |
| 单元测试 | `pnpm test`（4 文件 / 27 条） | 全通过 |
| 测试中心（单测登记） | `rdd-test run --run deliver-2026-12-26-hand-by-hand --node n33 --feature desktop-unit` | `TC-UNIT-001` 通过，回执 `d9cd46ee-f34c-4799-a85b-b12d5e6967d9` |
| 测试中心（需求行为） | `HBB_DESKTOP_ADAPTER=tests/desktop/bindings/app.mjs rdd-test run … --feature desktop-workbench --status ready` | 实跑 20：**16 通过 / 4 失败**，回执 `36b2a2aa-7b2e-4710-9ffc-66740dc564f5` |
| 冒烟（真实应用） | 绑定驱动：启动 → 空库三入口 → 入库一门课 → `recent.record` → 首页出现「继续学习」→ 打开课程进入 `/study/:id?task=…` → 正常重启 → 记录仍在 → 进程退出、profile 清理 | 全部符合预期（见 §5.2） |

### 5.1 行为用例结果

通过（16）：TC-001、TC-003、TC-004、TC-005、TC-006、TC-010、TC-012、TC-014、TC-015、TC-016、TC-017、TC-018、TC-020、TC-021、TC-023、TC-025。

失败（4，均为「按课程保存的正式任务位置」）：

| 用例 | 断言 | 实际 | 归属 |
|---|---|---|---|
| TC-011 | 打开课程 A 回到 A 自己的 `A-T2` | `position.taskId = null`（A 不是最近学习指向的课程，`/study/A` 无 `task` 参数） | 按课程进度表归 #4；#1 只有单指针最近学习（D12/CTO 关键契约 2） |
| TC-013 | 课程 A 的进度不被 B 覆盖（`A-T1`） | 同上 `null` | 同上 |
| TC-022 | 重启后课程 A 不回退到起点（`A-T2`） | 同上 `null` | 同上 |
| TC-024 | 未学习过的课程打开后也给出「可继续的任务位置」 | `null`（无记录时 `recent` 为空，入口不带 `task`） | 首个可学任务 / 任务位置解析归 #4（CTO 路由表：`/study/:courseId` 占位，任务为空时由 #4 从首项开始） |

这 4 条不通过不是 #1 的存储或渲染缺陷：`recent_learning` 按设计只保存「最近一次实际学习」的单指针，按课程的正式进度由 #4 写入
自己的表；#1 已按其契约预留 `useLearningRecordLookup`（#4 交付后改为查进度存储即可让多门课显示「继续学习」）与
`StudyPage` 占位。QA 报告（`report/workers/n5.md` §7.3）也已把 TC-011～014、TC-021/022/025 标为跨功能依赖。

### 5.2 冒烟实际观察（绑定驱动，临时 profile）

- 启动：无登录/注册界面；首页标题「你的本地工作台」；导航三处可点；AI 入口 `disabled` 且有「未配置 AI 服务」。
- 空库：课程库 0 门；空态同时给出「导入课程包」「手动创建」且 `空课程库 → 开始学习` 不出现最近学习卡片。
- 入库 `冒烟课程`（经 `library.register`，即 #3 的登记契约）：课程库出现 1 门，主操作「开始学习」，路径 `/study/<id>`。
- `recent.record {taskId:'T2'}`（即 #4 的写入点）：首页出现最近学习卡（课程、上次任务）、该课程变「继续学习」（`/study/<id>?task=T2`）。
- 打开课程 → `/study/<id>?task=T2`，学习页 `data-course-id`/`data-task-id` 正确。
- 正常退出（`app.quit()` → `before-quit` 关闭数据库）→ 同一 profile 重启：记录仍指向该课程与 `T2`。
- 断网模拟（CDP `Network.emulateNetworkConditions offline`）下三处导航与课程库读取正常。

## 6. 缺口与风险

1. **TC-011/013/022/024 依赖 #4 正式进度**（见 §5.1），需在 #4 交付后复验；#1 不新增按课程的进度表以免与 #4 存储重复。
2. **安装包未实跑**：`electron-builder.yml` 已就绪，但 `electron-builder` 依赖（`app-builder-bin`）在本机下载超时，已从 devDependencies 移除，
   打包需在有网络的构建机按 `electron-builder.yml` 执行。生产 CSP 头经 `onHeadersReceived` 注入、开发模式跳过，尚未在打包产物中复核。
3. **导入 / 新建的实际落盘**：#3（包读取/授权/入库）、#8（草稿表）未交付；#1 只交付入口、弹窗壳与数据接入点。
   拒绝授权提示（「未读取、未执行」）与导入成功提示已实现并在 `ImportBackend` 返回对应结果时触发。
4. **主题与占用空间**：未纳入 S1（CTO X3），定稿稿中的深浅色切换未实现；`docs` 中若要求再纳入，需 PM 确认后补 `settings.ui.theme`。
5. **原生模块准备步骤**：`pnpm install` 依赖 GitHub/npmmirror 可达；离线环境需预置预编译包或用 `HBB_NATIVE_PREBUILD_URL`。
   若换 Electron 大版本，须同步重新准备对应 ABI 的 `better_sqlite3.node`。
6. **测试绑定覆盖面**：`studyTask`/`seedCourse`/`removeCourse` 走交付的 IPC 契约（数据面），不是 UI 点击；UI 断言（页面标记、
   按钮文案、路径、禁用态、最近学习卡）都来自真实渲染结果。真实导入向导（系统文件选择器）与系统授权弹窗无法自动化，
   由 #3/#5 提供后端后人工验收。

## 7. 给 QA 的复现要点

- 先 `pnpm install`、`pnpm build`；设 `HBB_DESKTOP_ADAPTER=tests/desktop/bindings/app.mjs` 后按 §5 命令跑测试中心。
- 每个用例使用独立临时 profile（`%TEMP%\hbb-profile-*`，结束时删除），不接触真实 `%APPDATA%\HandByHand`。
- 存储失败分支（V7）：把随机字节写入 `<userData>\data\app.db` 后启动，观察 `app.bootstrap` 返回 `status:'error'` + `STORAGE_ERROR`、
  ErrorView 显示数据目录、原文件未被重建；对应单测见 `src/main/database.test.ts`。
