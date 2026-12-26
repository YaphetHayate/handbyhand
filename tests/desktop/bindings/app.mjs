/**
 * 桌面工作台测试绑定（DEV 交付的实现侧，对应 QA 适配层 tests/desktop/adapter.mjs）
 *
 * 驱动的是真实应用：启动构建后的 Electron（主进程 + preload + 渲染层），
 * 「看」经 CDP 读取真实渲染结果的语义标记（data-testid），
 * 「做」经交付的 window.desktop.* IPC 契约（课程入库 = #3 的登记点；正式学习 = #4 的
 * recent.record 写入点；试学 = #8 不写入的约定）。不使用任何测试专用产品分支。
 *
 * 环境要求：apps/desktop 已完成 `pnpm build`，且依赖（Electron、better-sqlite3）已安装。
 * 使用方式：HBB_DESKTOP_ADAPTER=tests/desktop/bindings/app.mjs
 */

import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const BINDING_DIR = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(BINDING_DIR, '..', '..', '..')
const APP_DIR = join(REPO_ROOT, 'apps', 'desktop')
const MAIN_ENTRY = join(APP_DIR, 'out', 'main', 'index.js')

const READY_TIMEOUT_MS = 25_000
const ACTION_TIMEOUT_MS = 15_000
const EXIT_TIMEOUT_MS = 8_000
const POLL_INTERVAL_MS = 120

const PAGE_MARKERS = {
  home: '[data-testid="home-page"]',
  library: '[data-testid="library-page"]',
  settings: '[data-testid="settings-page"]',
}

const SCREEN_PATHS = {
  home: '/',
  library: '/library',
  settings: '/settings',
}

function sleep(ms) {
  return new Promise(done => setTimeout(done, ms))
}

function electronBinary() {
  const requireFromApp = createRequire(join(APP_DIR, 'package.json'))
  const binary = requireFromApp('electron')
  if (typeof binary !== 'string' || !existsSync(binary)) {
    throw new Error('未找到 Electron 运行时：请先在 apps/desktop 安装依赖（pnpm install）。')
  }
  return binary
}

function findFreePort() {
  return new Promise((resolvePort, reject) => {
    const server = createServer()
    server.unref()
    server.on('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      server.close(() => resolvePort(port))
    })
  })
}

class CdpConnection {
  constructor(socket) {
    this.socket = socket
    this.nextId = 1
    this.pending = new Map()
    this.isClosed = false
    socket.addEventListener('message', event => {
      let message
      try {
        message = JSON.parse(event.data)
      } catch {
        return
      }
      if (typeof message.id !== 'number') return
      const waiter = this.pending.get(message.id)
      if (!waiter) return
      this.pending.delete(message.id)
      if (message.error) waiter.reject(new Error(`CDP 错误：${message.error.message}`))
      else waiter.resolve(message.result)
    })
    socket.addEventListener('close', () => {
      this.isClosed = true
      for (const waiter of this.pending.values()) waiter.reject(new Error('调试连接已关闭'))
      this.pending.clear()
    })
  }

  static async connect(url) {
    const socket = new WebSocket(url)
    await new Promise((done, reject) => {
      socket.addEventListener('open', done, { once: true })
      socket.addEventListener('error', () => reject(new Error('无法连接渲染进程调试端口')), {
        once: true,
      })
    })
    return new CdpConnection(socket)
  }

  send(method, params = {}) {
    if (this.isClosed) return Promise.reject(new Error('调试连接已关闭'))
    return new Promise((resolveSend, reject) => {
      const id = this.nextId++
      this.pending.set(id, { resolve: resolveSend, reject })
      this.socket.send(JSON.stringify({ id, method, params }))
    })
  }

  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    })
    if (result.exceptionDetails) {
      const description =
        result.exceptionDetails.exception?.description ?? result.exceptionDetails.text
      throw new Error(`页面脚本执行失败：${description}`)
    }
    return result.result.value
  }

  close() {
    try {
      this.socket.close()
    } catch {
      // 已关闭时忽略
    }
  }
}

async function waitForDebugTarget(port, timeoutMs) {
  const deadline = Date.now() + timeoutMs
  let lastError = null
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/list`)
      if (response.ok) {
        const targets = await response.json()
        const page = targets.find(
          target =>
            target.type === 'page' &&
            typeof target.webSocketDebuggerUrl === 'string' &&
            !String(target.url).startsWith('devtools://'),
        )
        if (page) return page
      }
    } catch (error) {
      lastError = error
    }
    await sleep(POLL_INTERVAL_MS)
  }
  throw new Error(
    `等待渲染进程调试目标超时（端口 ${port}）${lastError ? `：${lastError.message}` : ''}`,
  )
}

function killProcessTree(pid) {
  spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' })
}

function quoteForPage(value) {
  return JSON.stringify(value)
}

async function readRecent(session) {
  const record = await session.evaluate('window.desktop.recent.get()')
  return record ?? null
}

/**
 * 启动一份独立本机 profile 的应用实例，并提供适配层契约要求的会话方法。
 */
function createApplication(profileDir, options) {
  const state = {
    child: null,
    port: null,
    cdp: null,
    hasExited: false,
    exitCode: null,
    stderrTail: '',
  }

  const session = {
    async start() {
      if (!existsSync(MAIN_ENTRY)) {
        throw new Error(`应用尚未构建：缺少 ${MAIN_ENTRY}。请先运行 pnpm build。`)
      }
      const port = await findFreePort()
      // 调用方环境可能带 ELECTRON_RUN_AS_NODE（例如 vitest 用 Electron 的 Node 跑单测），
      // 这里必须清掉，否则 Electron 会以 Node 模式执行入口而不启动应用。
      const childEnv = { ...process.env }
      delete childEnv.ELECTRON_RUN_AS_NODE
      const child = spawn(electronBinary(), [APP_DIR], {
        cwd: REPO_ROOT,
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
        env: {
          ...childEnv,
          HBB_USER_DATA: profileDir,
          HBB_HIDDEN: '1',
          HBB_DEBUG_PORT: String(port),
        },
      })
      state.child = child
      state.port = port
      state.hasExited = false
      state.exitCode = null
      state.stderrTail = ''
      child.stderr?.setEncoding('utf8')
      child.stderr?.on('data', chunk => {
        state.stderrTail = (state.stderrTail + chunk).slice(-4000)
      })
      child.on('exit', code => {
        state.hasExited = true
        state.exitCode = code
      })

      const target = await waitForDebugTarget(port, READY_TIMEOUT_MS).catch(error => {
        killProcessTree(child.pid)
        throw new Error(`${error.message}\n应用错误输出：${state.stderrTail || '（无）'}`)
      })
      state.cdp = await CdpConnection.connect(target.webSocketDebuggerUrl)
      await session.waitFor(
        `document.querySelector('[data-testid="app-shell"], [data-testid="error-view"]') !== null`,
        READY_TIMEOUT_MS,
      )
      if (options.ai === 'configured') {
        await session.evaluate(`window.desktop.settings.set('ai', { configured: true })`)
      }
      if (options.network === 'offline') await session.setNetwork('offline')
    },

    async evaluate(expression) {
      if (!state.cdp) throw new Error('应用未启动')
      return state.cdp.evaluate(expression)
    },

    async waitFor(expression, timeoutMs = ACTION_TIMEOUT_MS) {
      const deadline = Date.now() + timeoutMs
      while (Date.now() < deadline) {
        try {
          const isReady = await session.evaluate(`Boolean(${expression})`)
          if (isReady) return true
        } catch {
          // 页面重载期间执行上下文切换，继续轮询
        }
        await sleep(POLL_INTERVAL_MS)
      }
      throw new Error(`等待界面状态超时：${expression}`)
    },

    async reload() {
      try {
        await session.evaluate('(() => { location.reload(); return true })()')
      } catch {
        // 重载会中断当前执行上下文
      }
      await sleep(200)
      await session.waitFor(
        `document.querySelector('[data-testid="app-shell"], [data-testid="error-view"]') !== null`,
        READY_TIMEOUT_MS,
      )
    },

    async exit() {
      if (!state.child) return
      try {
        await session.evaluate('(() => { window.desktop.app.quit(); return true })()')
      } catch {
        // 退出过程中执行上下文被销毁
      }
      const deadline = Date.now() + EXIT_TIMEOUT_MS
      while (Date.now() < deadline && !state.hasExited) await sleep(POLL_INTERVAL_MS)
      if (!state.hasExited && state.child.pid) killProcessTree(state.child.pid)
      const forceDeadline = Date.now() + 2000
      while (Date.now() < forceDeadline && !state.hasExited) await sleep(POLL_INTERVAL_MS)
      state.cdp?.close()
      state.cdp = null
      state.child = null
    },

    async crash() {
      if (state.child?.pid) killProcessTree(state.child.pid)
      const deadline = Date.now() + EXIT_TIMEOUT_MS
      while (Date.now() < deadline && !state.hasExited) await sleep(POLL_INTERVAL_MS)
      state.cdp?.close()
      state.cdp = null
      state.child = null
    },

    async loginPrompts() {
      return session.evaluate(`(() => {
        const prompts = []
        if (document.querySelector('input[type="password"]') !== null) prompts.push({ kind: 'password-field' })
        const labels = [...document.querySelectorAll('button, a, [role="button"]')]
          .map(element => (element.textContent || '').trim())
        const loginLabels = ['登录', '注册', '立即登录', '创建账号', 'Sign in', 'Log in']
        for (const label of labels) if (loginLabels.includes(label)) prompts.push({ kind: label })
        return prompts
      })()`)
    },

    async open(screen) {
      const path = SCREEN_PATHS[screen]
      if (!path) throw new Error(`未知界面试图：${screen}`)
      const hasShell = await session.evaluate(
        `document.querySelector('[data-testid="app-shell"]') !== null`,
      )
      if (!hasShell) throw new Error('应用外壳未就绪，无法导航')
      await session.evaluate(`(() => {
        const button = document.querySelector('[data-testid="nav-item"][data-path="${path}"]')
        if (!button) throw new Error('导航入口缺失：${screen}')
        button.click()
        return true
      })()`)
      await session.waitFor(`document.querySelector('${PAGE_MARKERS[screen]}') !== null`)
      return session.evaluate(`(() => {
        const titleNode = document.querySelector('[data-testid="page-title"]')
        const entries = []
        const pushEntry = (id, label, kind, enabled, path = null) =>
          entries.push({ id, label, kind, enabled, path })
        for (const node of document.querySelectorAll('[data-testid="nav-item"]')) {
          pushEntry(node.dataset.path, (node.textContent || '').trim(), 'navigation', !node.disabled)
        }
        for (const node of document.querySelectorAll('[data-testid="page-action"]')) {
          const kind = node.dataset.entry === 'ai' ? 'ai' : 'action'
          pushEntry(
            node.dataset.entry,
            (node.textContent || '').trim(),
            kind,
            !node.disabled,
            node.dataset.path || null,
          )
        }
        for (const node of document.querySelectorAll('[data-testid="empty-entry"]')) {
          const kind = node.dataset.entry === 'ai' ? 'ai' : 'action'
          pushEntry(node.dataset.entry, node.dataset.label || (node.textContent || '').trim(), kind, node.dataset.enabled === 'true')
        }
        for (const node of document.querySelectorAll('[data-testid="course-primary-action"]')) {
          const item = node.closest('[data-testid="course-item"]')
          pushEntry(
            'course:' + (item?.dataset.courseId || ''),
            (node.textContent || '').trim(),
            'action',
            !node.disabled,
            node.dataset.path || null,
          )
        }
        const continueButton = document.querySelector('[data-testid="continue-learning"]')
        if (continueButton) pushEntry('continue-learning', (continueButton.textContent || '').trim(), 'recent-learning', !continueButton.disabled)
        const screenName = document.querySelector('[data-testid="home-page"]')
          ? 'home'
          : document.querySelector('[data-testid="library-page"]')
            ? 'library'
            : document.querySelector('[data-testid="settings-page"]')
              ? 'settings'
              : (location.hash || '').replace('#', '')
        return { screen: screenName, title: (titleNode?.textContent || '').trim(), entries }
      })()`)
    },

    async libraryState() {
      await session.open('library')
      return session.evaluate(`(() => {
        const courses = [...document.querySelectorAll('[data-testid="course-item"]')].map(node => ({
          id: node.dataset.courseId,
          name: node.dataset.courseName || (node.querySelector('.course-title')?.textContent || '').trim(),
        }))
        const emptyHints = { import: null, create: null, ai: null }
        for (const node of document.querySelectorAll('[data-testid="empty-entry"]')) {
          emptyHints[node.dataset.entry] = {
            id: node.dataset.entry,
            label: node.dataset.label || (node.textContent || '').trim(),
            kind: node.dataset.entry === 'ai' ? 'ai' : 'action',
            enabled: node.dataset.enabled === 'true',
          }
        }
        return { courses, emptyHints }
      })()`)
    },

    async findCourseId(name) {
      const entries = await session.evaluate('window.desktop.library.list()')
      const match = entries.find(entry => entry.title === name)
      return match ? match.courseId : null
    },

    /**
     * 使课程入库：调用 #3 将使用的登记契约（library.register）。
     * #1 的导入弹窗只到「不可用」状态（课程包读取归 #3），因此这里走数据面接入点。
     */
    async seedCourse({ name }) {
      const courseId = `course-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
      const input = {
        courseId,
        title: name,
        summary: '测试用课程（由应用自身的登记契约入库）',
        chapterCount: 8,
        packageVersion: 1,
        contentDir: courseId,
      }
      const entry = await session.evaluate(
        `window.desktop.library.register(${quoteForPage(input)})`,
      )
      await session.reload()
      return { id: entry.courseId, name: entry.title }
    },

    async removeCourse({ name }) {
      const courseId = await session.findCourseId(name)
      if (!courseId) throw new Error(`课程不在库中，无法移除：${name}`)
      await session.evaluate(`window.desktop.library.remove(${quoteForPage(courseId)})`)
      await session.reload()
    },

    /**
     * 进入该任务的正式学习：调用 #4 将使用的 recent.record 写入点。
     * #1 只提供存储与判定；任务位置与进度由 #4 交付后成为真实写入方。
     */
    async studyTask({ courseName, taskId }) {
      const courseId = await session.findCourseId(courseName)
      if (!courseId) throw new Error(`课程不在库中，无法进入学习：${courseName}`)
      const input = {
        courseId,
        taskId,
        taskTitle: `任务 ${taskId}`,
        studiedAt: new Date().toISOString(),
      }
      await session.evaluate(`window.desktop.recent.record(${quoteForPage(input)})`)
      await session.reload()
    },

    /**
     * 作者试学：#8 课程创作尚未交付，当前构建没有任何试学入口。
     * 这里必须失败而不是空转——空转会让「试学不写最近学习」的用例在无行为可测时假通过。
     */
    async previewCourse() {
      throw new Error('作者试学归 #8 课程创作工作台，当前构建尚未交付试学入口')
    },

    async recentLearning() {
      const recent = await readRecent(session)
      if (!recent) return null
      const course = await session.evaluate(
        `window.desktop.library.get(${quoteForPage(recent.courseId)})`,
      )
      return {
        courseId: recent.courseId,
        courseName: course ? course.title : '',
        taskId: recent.taskId,
      }
    },

    async aiState() {
      return session.evaluate(`(async () => {
        const ai = await window.desktop.settings.get('ai')
        const navBlocked = [...document.querySelectorAll('[data-testid="nav-item"]')].some(node => node.disabled)
        const shell = document.querySelector('[data-testid="app-shell"]') !== null
        return { configured: ai !== undefined, entryBlocked: navBlocked || !shell }
      })()`)
    },

    async setNetwork(network) {
      if (network !== 'offline' && network !== 'online') return
      await state.cdp.send('Network.enable')
      await state.cdp.send('Network.emulateNetworkConditions', {
        offline: network === 'offline',
        latency: 0,
        downloadThroughput: -1,
        uploadThroughput: -1,
      })
    },

    async openCourse({ name }) {
      const library = await session.libraryState()
      const course = library.courses.find(entry => entry.name === name)
      if (!course) throw new Error(`课程库中找不到课程：${name}`)
      await session.evaluate(`(() => {
        const item = [...document.querySelectorAll('[data-testid="course-item"]')]
          .find(node => node.dataset.courseName === ${quoteForPage(name)})
        if (!item) throw new Error('课程卡已不在页面中')
        item.querySelector('[data-testid="course-primary-action"]').click()
        return true
      })()`)
      await session.waitFor(`location.hash.startsWith('#/study/')`, READY_TIMEOUT_MS)
      await session.waitFor(
        `document.querySelector('[data-testid="study-page"], [data-testid="study-not-found"]') !== null`,
      )
      const opened = await session.evaluate(`(() => {
        const page = document.querySelector('[data-testid="study-page"]')
        const hashQuery = location.hash.split('?')[1] || ''
        const taskId = page?.dataset.taskId || new URLSearchParams(hashQuery).get('task') || null
        return {
          id: page?.dataset.courseId || '',
          name: page?.dataset.courseName || '',
          taskId,
        }
      })()`)
      const recent = await readRecent(session)
      const taskTitle =
        recent && recent.courseId === opened.id && recent.taskId === opened.taskId
          ? recent.taskTitle
          : null
      return {
        id: opened.id,
        name: opened.name,
        position: {
          courseId: opened.id,
          courseName: opened.name,
          taskId: opened.taskId,
          taskTitle,
        },
      }
    },

    /** 当前高亮的导航项路径（aria-current=page），用于校验返回后仍停在同一工作区。 */
    async currentNav() {
      return session.evaluate(
        `document.querySelector('[data-testid="nav-item"][aria-current="page"]')?.dataset.path ?? null`,
      )
    },

    /** 在课程库按名称查找：向搜索框输入，返回过滤后可见的课程名。 */
    async searchLibrary(query) {
      await session.open('library')
      await session.evaluate(`(() => {
        const input = document.querySelector('[data-testid="course-search"]')
        if (!input) throw new Error('课程库缺少名称搜索框')
        const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
        setValue.call(input, ${quoteForPage(query)})
        input.dispatchEvent(new Event('input', { bubbles: true }))
        return true
      })()`)
      await sleep(120)
      return session.evaluate(
        `[...document.querySelectorAll('[data-testid="course-item"]')].map(node => node.dataset.courseName)`,
      )
    },

    /**
     * 点击当前页的主操作入口（首页/课程库顶部的「导入课程包」「新建课程」）。
     * 返回点击后的页面标识；用于验证草稿入口等路径不写最近学习（D12）。
     */
    async clickPageAction(entry) {
      await session.evaluate(`(() => {
        const button = document.querySelector('[data-testid="page-action"][data-entry="${entry}"]')
        if (!button) throw new Error('页面缺少入口：${entry}')
        button.click()
        return true
      })()`)
      await sleep(200)
      return session.evaluate(`(() => ({
        hash: location.hash,
        authorPage: document.querySelector('[data-testid="author-page"]') !== null,
      }))()`)
    },

    /** 当前页面的可见文本（用于判定文案是否只描述本机能力、是否要求账号）。 */
    async bodyText() {
      return session.evaluate('document.body.innerText')
    },

    async restart() {
      await session.exit()
      await session.start()
    },

    async crashAndRelaunch() {
      await session.crash()
      await session.start()
    },

    async close() {
      await session.exit()
      try {
        rmSync(profileDir, { recursive: true, force: true })
      } catch {
        // profile 清理失败不影响用例结论
      }
    },
  }

  return session
}

export async function createDesktopDriver() {
  if (!existsSync(MAIN_ENTRY)) {
    return {
      available: false,
      reason: `应用尚未构建（缺少 ${MAIN_ENTRY}），先运行 pnpm build 再用同一命令复跑`,
      launch: async () => {
        throw new Error('应用尚未构建')
      },
    }
  }

  return {
    available: true,
    reason: '',
    async launch(options = {}) {
      const normalized = { ai: 'unset', network: 'online', ...options }
      const profileDir = mkdtempSync(join(tmpdir(), 'hbb-profile-'))
      const app = createApplication(profileDir, normalized)
      try {
        await app.start()
      } catch (error) {
        try {
          await app.close()
        } catch {
          // 清理失败不掩盖启动错误
        }
        throw error
      }
      return app
    },
  }
}
