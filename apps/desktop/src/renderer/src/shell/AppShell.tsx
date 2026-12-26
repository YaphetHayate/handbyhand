import type { ReactNode } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useBootstrap } from '../hooks/useBootstrap'
import { APP_PATHS } from '../lib/app-paths'
import { BookIcon, HomeIcon, LibraryIcon, SettingsIcon } from '../components/icons'
import { ToastProvider } from './Toast'

interface NavItem {
  path: string
  label: string
  icon: ReactNode
}

const NAV_ITEMS: NavItem[] = [
  { path: APP_PATHS.home, label: '首页', icon: <HomeIcon /> },
  { path: APP_PATHS.library, label: '课程库', icon: <LibraryIcon /> },
  { path: APP_PATHS.settings, label: '设置', icon: <SettingsIcon /> },
]

function isCurrentPath(pathname: string, itemPath: string): boolean {
  if (itemPath === APP_PATHS.home) return pathname === APP_PATHS.home
  return pathname === itemPath || pathname.startsWith(`${itemPath}/`)
}

/** 导航母版：左侧 248px 固定导航 + 右侧单列内容区（<900px 折叠为顶部横行）。 */
export function AppShell() {
  const { payload } = useBootstrap()
  const location = useLocation()
  const navigate = useNavigate()

  if (!payload) return null

  const appInfo = payload.appInfo

  return (
    <ToastProvider>
      <div className="app" data-testid="app-shell">
        <aside className="sidebar" aria-label="主导航">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              <BookIcon strokeWidth="1.8" stroke="#fff" />
            </span>
            <span>
              <span className="brand-name">手把手</span>
              <span className="brand-sub">本地工作台</span>
            </span>
          </div>
          <nav className="nav" aria-label="页面">
            {NAV_ITEMS.map(item => {
              const isCurrent = isCurrentPath(location.pathname, item.path)
              return (
                <button
                  key={item.path}
                  type="button"
                  data-testid="nav-item"
                  data-path={item.path}
                  aria-current={isCurrent ? 'page' : undefined}
                  onClick={() => navigate(item.path)}
                >
                  {item.icon}
                  {item.label}
                </button>
              )
            })}
          </nav>
          <div className="sidebar-foot">
            <div className="storage" data-testid="storage-status">
              <span className="dot" aria-hidden="true" />
              本地存储 · 已就绪
            </div>
            <p className="local-note">
              课程与学习记录只保存在这台电脑。
              <br />
              不需要账号，也不会自动上传。
            </p>
            <span className="version">
              版本 {appInfo.version} · Windows
            </span>
          </div>
        </aside>
        <main className="main" id="main">
          <Outlet />
        </main>
      </div>
    </ToastProvider>
  )
}
