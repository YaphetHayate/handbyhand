/**
 * 让 vitest 跑在 Electron 自带的 Node 上（ELECTRON_RUN_AS_NODE）。
 *
 * 原因：better-sqlite3 的原生模块按 Electron 的 ABI（119）预编译；宿主 Node 24 的 ABI 不同，
 * 直接 `vitest` 会在加载原生模块时失败。用 Electron 的 Node 跑，数据层单测与产品运行时同 ABI。
 */
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const APP_DIR = dirname(dirname(fileURLToPath(import.meta.url)))
const requireFromApp = createRequire(join(APP_DIR, 'package.json'))
const electronBinary = requireFromApp('electron')
const vitestEntry = requireFromApp.resolve('vitest/vitest.mjs')

const child = spawn(electronBinary, [vitestEntry, 'run', ...process.argv.slice(2)], {
  cwd: APP_DIR,
  stdio: 'inherit',
  windowsHide: true,
  env: {
    ...process.env,
    ELECTRON_RUN_AS_NODE: '1',
  },
})

child.on('exit', code => {
  process.exitCode = code ?? 1
})
