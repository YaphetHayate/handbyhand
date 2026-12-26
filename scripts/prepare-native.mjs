/**
 * 放置 better-sqlite3 的 Electron ABI 预编译二进制。
 *
 * 为什么需要：本机没有 C++ 工具链（VS 缺 VC++ toolset），better-sqlite3 的
 * prebuild-install 在「没有对应 ABI 预编译产物」时会回落到 node-gyp 编译并失败。
 * 应用运行在 Electron 28.3.3（Node ABI 119），官方 Release 提供了 electron-v119-win32-x64
 * 预编译包；本脚本在 pnpm install 之后把它解包到 better-sqlite3/build/Release。
 *
 * 幂等：目标文件已存在则直接退出；网络失败给出明确的可重试说明。
 */
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { get } from 'node:https'

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const APP_DIR = join(REPO_ROOT, 'apps', 'desktop')
const ELECTRON_TARGET = '28.3.3'
const ELECTRON_ABI = 119
const PACKAGE_VERSION = '11.3.0'
const BINARY_NAME = 'better_sqlite3.node'

const PREBUILD_URLS = [
  `https://registry.npmmirror.com/-/binary/better-sqlite3/v${PACKAGE_VERSION}/better-sqlite3-v${PACKAGE_VERSION}-electron-v${ELECTRON_ABI}-win32-x64.tar.gz`,
  `https://github.com/WiseLibs/better-sqlite3/releases/download/v${PACKAGE_VERSION}/better-sqlite3-v${PACKAGE_VERSION}-electron-v${ELECTRON_ABI}-win32-x64.tar.gz`,
]

function locateBetterSqlite3Dir() {
  const requireFromApp = createRequire(join(APP_DIR, 'package.json'))
  try {
    return dirname(requireFromApp.resolve('better-sqlite3/package.json'))
  } catch {
    return null
  }
}

function download(url, redirects = 0) {
  return new Promise((done, reject) => {
    const request = get(url, { timeout: 120_000 }, response => {
      const status = response.statusCode ?? 0
      if (status >= 300 && status < 400 && response.headers.location && redirects < 5) {
        response.resume()
        done(download(new URL(response.headers.location, url).href, redirects + 1))
        return
      }
      if (status !== 200) {
        response.resume()
        reject(new Error(`HTTP ${status}`))
        return
      }
      const chunks = []
      response.on('data', chunk => chunks.push(chunk))
      response.on('end', () => done(Buffer.concat(chunks)))
      response.on('error', reject)
    })
    request.on('timeout', () => request.destroy(new Error('下载超时')))
    request.on('error', reject)
  })
}

/** 极简 tar 解析：只取出普通文件，足够处理预编译包。 */
function extractTarEntries(tarBuffer) {
  const files = []
  let offset = 0
  while (offset + 512 <= tarBuffer.length) {
    const header = tarBuffer.subarray(offset, offset + 512)
    const rawName = header.subarray(0, 100).toString('utf8').replace(/\0.*$/, '')
    if (!rawName) break
    const sizeField = header
      .subarray(124, 136)
      .toString('ascii')
      .replace(/\0.*$/, '')
      .trim()
    const size = Number.parseInt(sizeField, 8) || 0
    const typeFlag = String.fromCharCode(header[156] || 48)
    const dataStart = offset + 512
    const data = tarBuffer.subarray(dataStart, dataStart + size)
    if (typeFlag === '0' || typeFlag === '\0') files.push({ name: rawName, data })
    offset = dataStart + Math.ceil(size / 512) * 512
  }
  return files
}

async function main() {
  const packageDir = locateBetterSqlite3Dir()
  if (!packageDir) {
    console.log('[native] 未找到 better-sqlite3，跳过（安装尚未完成）')
    return
  }
  const releaseDir = join(packageDir, 'build', 'Release')
  const target = join(releaseDir, BINARY_NAME)
  if (existsSync(target)) {
    console.log('[native] better-sqlite3 原生模块已就位，跳过')
    return
  }

  const urls = process.env.HBB_NATIVE_PREBUILD_URL
    ? [process.env.HBB_NATIVE_PREBUILD_URL, ...PREBUILD_URLS]
    : PREBUILD_URLS
  let lastError = null
  for (const url of urls) {
    try {
      const archive = await download(url)
      const entries = extractTarEntries(gunzipSync(archive))
      const binary = entries.find(entry => entry.name.endsWith(BINARY_NAME))
      if (!binary) throw new Error('预编译包中未找到 ' + BINARY_NAME)
      mkdirSync(releaseDir, { recursive: true })
      writeFileSync(target, binary.data)
      console.log(
        `[native] 已放置 better-sqlite3 Electron ${ELECTRON_TARGET}（ABI ${ELECTRON_ABI}）原生模块：${target}`,
      )
      return
    } catch (error) {
      lastError = error
      console.warn(`[native] 预编译下载失败：${url} （${error.message}）`)
    }
  }
  throw new Error(
    `无法准备 better-sqlite3 原生模块：${lastError?.message ?? '未知错误'}。` +
      ' 可重试 `pnpm run native:prepare`，或用 HBB_NATIVE_PREBUILD_URL 指向本地/镜像的预编译包。',
  )
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
