/// <reference types="vite/client" />

import type { DesktopApi } from '../../shared/api'

declare global {
  interface Window {
    /** 由 preload 经 contextBridge 注入；渲染层是唯一的调用方向。 */
    desktop: DesktopApi
  }
}

export {}
