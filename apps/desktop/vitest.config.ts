import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// 两个测试 project 等价形态：主进程/共享模块跑 node 环境，渲染层跑 jsdom（含 Testing Library）。
// 用 environmentMatchGlobs 在同一配置内分派，避免维护两份配置。
export default defineConfig({
  plugins: [react()],
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    environment: 'node',
    environmentMatchGlobs: [['**/src/renderer/**', 'jsdom']],
    restoreMocks: true,
  },
})
