# 设计系统 · Tokens（累积登记）

> 跨需求复用的 Token 登记。完整视觉参数以各定稿稿内 CSS 变量与计算样式为准；此处只登记键级事实，避免与稿重复。
> 首次登记：2026-12-26（#1 桌面应用与本地工作台，E2 方向定稿）。

## Primitive 层

| 键 | 值 | 用途 |
|---|---|---|
| primitive.blue.600 | #2F5FC4 | 品牌主色 |
| primitive.blue.700 | #22499F | 主色压深 |
| primitive.blue.100 | #EBF0FA | 主色浅底 |
| primitive.gray.0 | #FFFFFF | 纯白表面 |
| primitive.gray.50 | #F5F6F8 | 次级表面 |
| primitive.gray.100 | #ECEEF2 | 三级表面 |
| primitive.gray.200 | #E4E6EB | 描边 |
| primitive.gray.300 | #D2D6DD | 强描边 |
| primitive.gray.900 | #1B1F26 | 正文 |
| primitive.gray.700 | #4F5563 | 次要文字 |
| primitive.gray.500 | #6A7080 | 辅助文字 |
| primitive.red.700 | #B4332F | 错误 |
| primitive.green.700 | #1F6F4A | 成功 |
| primitive.amber.700 | #7A5512 | 提示 |

## Semantic 层（浅色 / 深色）

| 键 | 浅色 | 深色 | 用途 |
|---|---|---|---|
| color.bg | #F4F5F7 | #141619 | 应用底色 |
| color.surface | #FFFFFF | #1C1F24 | 卡片/侧栏 |
| color.surface-2 | #F5F6F8 | #23272D | 次级填充 |
| color.surface-3 | #ECEEF2 | #2B3037 | 按下/选中 |
| color.line | #E4E6EB | #2C3138 | 控件描边 |
| color.line-strong | #D2D6DD | #3B414A | hover 描边 |
| color.hairline | rgba(22,30,46,.10) | rgba(255,255,255,.085) | 发丝分隔 |
| color.ink | #1B1F26 | #EEF0F3 | 正文 |
| color.ink-2 | #4F5563 | #AAB0BA | 次要 |
| color.ink-3 | #6A7080 | #8B919C | 辅助 |
| color.accent | #2F5FC4 | #6F9BEA | 强调/链接/焦点 |
| color.accent-deep | #22499F | #9BBCF2 | 强调文字 |
| color.accent-soft | #EBF0FA | #1F2B41 | 选中底 |
| color.accent-fill | #2F5FC4 | #3568D4 | 主按钮底 |
| color.danger / danger-soft | #B4332F / #FBEEEE | #F08A85 / #3A2426 | 错误 |
| color.ok / ok-soft | #1F6F4A / #E9F4EE | #6FC49A / #1E3229 | 成功 |
| color.warn-ink / warn-soft | #7A5512 / #FAF3E3 | #E3BB5E / #3A3018 | 提示 |
| font.family | Segoe UI Variable Text / PingFang SC / Microsoft YaHei UI / system-ui | 同 | 离线系统字体 |
| space.unit | 4px（8/12/16/24/32/40） | 同 | 间距节奏 |
| motion.duration / ease | 150ms / cubic-bezier(.2,.6,.2,1) | 同 | 过渡 |

## Component 层

| 键 | 值 | 用途 |
|---|---|---|
| radius.xl | 22px | 弹窗、大卡片 |
| radius.md | 16px | 课程卡、面板 |
| radius.sm | 12px | 控件、输入 |
| radius.xs | 8px | 小标签 |
| shadow.card | 0 1px 2px rgba(20,28,45,.04), 0 10px 30px -18px rgba(20,28,45,.14) | 卡片 |
| shadow.lift | 0 2px 4px rgba(20,28,45,.04), 0 16px 36px -18px rgba(20,28,45,.20) | 悬停 |
| shadow.pop | 0 2px 6px rgba(20,28,45,.06), 0 32px 80px -24px rgba(20,28,45,.32) | 弹窗 |
| layout.sidebar | 248px（<900px 折叠为顶部横行） | 导航母版 |
| control.height | 40px（按钮/输入）、32px（图标按钮） | 交互尺寸 |
