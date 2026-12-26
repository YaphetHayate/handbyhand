# 手把手教学 · 桌面工作台

Windows 本地学习与课程创作工作台（Electron + React + SQLite）。本仓库当前交付任务 #1
「桌面应用与本地工作台」：不登录、不配置 AI 也能到达首页、课程库与设置；课程入库后按名称
查找并打开；最近学习只反映真实正式学习记录；关闭重开后本机数据仍可用。

## 环境

- Windows 10/11 x64
- Node.js ≥ 20（开发机验证版本 24.16.0）
- pnpm 11（`packageManager` 固定为 pnpm@11.24.0）
- 无需 C++ 工具链：`better-sqlite3` 使用官方 Electron ABI 预编译产物，由 `pnpm install`
  之后的 `scripts/prepare-native.mjs` 放置；可用 `pnpm run native:prepare` 单独重试。

## 常用命令

```powershell
pnpm install          # 安装依赖并放置原生模块（postinstall）
pnpm typecheck        # 主进程 + 渲染层 TypeScript 检查
pnpm lint             # ESLint（flat config）
pnpm test             # 单元测试（vitest 跑在 Electron 自带 Node 上，与运行时同 ABI）
pnpm build            # electron-vite 构建 out/main · out/preload · out/renderer
pnpm dev              # 开发模式（HMR）
```

启动构建产物：`apps/desktop/node_modules/electron/dist/electron.exe apps/desktop`

## 目录

```
apps/desktop/src
├─ main/        主进程：启动序列、SQLite 迁移、IPC 注册、四个模块
├─ preload/     contextBridge 暴露 DesktopApi（唯一注入点）
├─ shared/      zod 契约、错误码、频道名、桌面 API 类型（无 Node/DOM 依赖）
└─ renderer/    React 渲染层：导航母版、首页、课程库、设置、占位页
tests/desktop/  QA 行为用例（tests/desktop/desktop.cases.mjs）与绑定（bindings/app.mjs）
```

## 数据边界

- `%APPDATA%\HandByHand\data\app.db`：课程库索引、最近学习单指针、设置（SQLite WAL）
- `%APPDATA%\HandByHand\courses\`、`projects\`、`logs\`：分别由课程包、实践环境与日志负责
- 无账号、无云端同步；不导出个人学习数据

## 本任务边界（交付说明见归档 dev/implementation-notes.md）

- 课程包读取/授权执行（#3）、任务位置与正式进度写入（#4）、创作与草稿（#8）、
  AI 服务配置（#2）尚未交付：学习页/创作页为可辨识占位，导入弹窗为「不可用」壳，
  对应接入点已按 `DesktopApi` 契约预留。
