import { createElement } from 'react'
import { createHashRouter, Navigate } from 'react-router-dom'
import { AppShell } from './shell/AppShell'
import { HomePage } from './pages/HomePage'
import { LibraryPage } from './pages/LibraryPage'
import { SettingsPage } from './pages/SettingsPage'
import { StudyPage } from './pages/study/StudyPage'
import { AuthorPage } from './pages/author/AuthorPage'
import { APP_PATHS } from './lib/app-paths'

/**
 * Hash 路由：file:// 加载下无需自定义协议，dev / prod 行为一致，刷新不丢路径。
 * 未知路径回到首页（不弹登录、不显示欢迎拦截页）。
 */
export const router = createHashRouter([
  {
    path: APP_PATHS.home,
    element: createElement(AppShell),
    children: [
      { index: true, element: createElement(HomePage) },
      { path: 'library', element: createElement(LibraryPage) },
      { path: 'settings', element: createElement(SettingsPage) },
      { path: 'study/:courseId', element: createElement(StudyPage) },
      { path: 'author/new', element: createElement(AuthorPage) },
      { path: 'author/:draftId', element: createElement(AuthorPage) },
      { path: '*', element: createElement(Navigate, { to: APP_PATHS.home, replace: true }) },
    ],
  },
])
