import type { DesktopApi } from '../../../shared/api'

let cachedApi: DesktopApi | null = null

/** 渲染层唯一的桌面能力入口：组件 → hooks/lib → 本文件 → window.desktop。 */
export function getDesktop(): DesktopApi {
  if (cachedApi) return cachedApi
  const exposed = window.desktop
  if (!exposed) {
    throw new Error('桌面 API 未注入：请通过桌面应用启动界面，而不是直接打开网页。')
  }
  cachedApi = exposed
  return cachedApi
}
