import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'

// 三层进程模型：main / preload / renderer 分别打包，主进程与预加载保持 Node 侧外部依赖
// （better-sqlite3 是原生模块，必须 external，由 Electron 运行时加载）。
export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
  },
  preload: {
    // 沙箱化 preload 只能 require('electron')：共享模块（含 zod）必须打进产物，
    // 不能像主进程那样保留外部依赖。
    build: {
      rollupOptions: {
        external: ['electron'],
      },
    },
  },
  renderer: {
    plugins: [react()],
  },
})
