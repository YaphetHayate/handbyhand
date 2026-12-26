/**
 * 桌面工作台单元测试入口（测试中心注册用）。
 * 实际执行 apps/desktop 的 vitest（跑在 Electron 自带 Node 上，与运行时同 ABI）。
 * 成功时末行打印 `RDD_PASS <selector>`；失败保留 vitest 输出并以退出码 1 结束。
 */
import { spawnSync } from 'node:child_process'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const selector = process.argv[2] ?? 'desktop-unit'
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const runner = join(repoRoot, 'apps', 'desktop', 'scripts', 'run-vitest.mjs')

const result = spawnSync(process.execPath, [runner, '--reporter=dot'], {
  cwd: repoRoot,
  stdio: 'inherit',
  env: { ...process.env },
})

if (result.error) {
  console.error(`无法启动单元测试：${result.error.message}`)
  process.exit(1)
}
if (result.status !== 0) {
  console.error(`单元测试未通过（退出码 ${result.status}）`)
  process.exit(1)
}

console.log(`RDD_PASS ${selector}`)
