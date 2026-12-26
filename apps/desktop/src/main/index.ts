import { join } from 'node:path'
import { app, BrowserWindow, session } from 'electron'
import { bootstrapApp, type AppContext } from './bootstrap'
import { registerIpcHandlers } from './ipc'

const APP_NAME = 'HandByHand'
const WINDOW_TITLE = '手把手教学'
const DEFAULT_WIDTH = 1280
const DEFAULT_HEIGHT = 800
const MIN_WIDTH = 1024
const MIN_HEIGHT = 700

let context: AppContext | null = null
let mainWindow: BrowserWindow | null = null

const isDev = !app.isPackaged
const isHiddenWindow = process.env.HBB_HIDDEN === '1'

/**
 * 单实例锁与数据目录都以 userData 为键：测试用 HBB_USER_DATA 隔离一份全新 profile，
 * 正常启动则固定到 %APPDATA%\HandByHand，不受 productName 中文影响。
 */
const userDataOverride = process.env.HBB_USER_DATA?.trim()
app.setName(APP_NAME)
if (userDataOverride) app.setPath('userData', userDataOverride)

const debugPort = process.env.HBB_DEBUG_PORT?.trim()
if (debugPort) {
  // 测试绑定经 CDP 驱动真实渲染进程；只影响启动参数，不改变产品行为。
  app.commandLine.appendSwitch('remote-debugging-port', debugPort)
  app.commandLine.appendSwitch('remote-allow-origins', '*')
}

function applyContentSecurityPolicy(): void {
  if (isDev) return
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self' data:",
    "connect-src 'self' https: http:",
  ].join('; ')
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [policy],
      },
    })
  })
}

function createWindow(): void {
  const window = new BrowserWindow({
    width: DEFAULT_WIDTH,
    height: DEFAULT_HEIGHT,
    minWidth: MIN_WIDTH,
    minHeight: MIN_HEIGHT,
    show: false,
    title: WINDOW_TITLE,
    backgroundColor: '#F4F5F7',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      devTools: isDev || !isHiddenWindow,
    },
  })
  mainWindow = window
  window.on('closed', () => {
    mainWindow = null
  })
  window.once('ready-to-show', () => {
    if (!isHiddenWindow) window.show()
  })

  const devServerUrl = process.env.ELECTRON_RENDERER_URL
  if (isDev && devServerUrl) {
    void window.loadURL(devServerUrl)
  } else {
    void window.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

function focusExistingWindow(): void {
  if (!mainWindow) return
  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.focus()
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', focusExistingWindow)

  app.on('before-quit', () => {
    context?.db?.close()
    context = null
  })

  app.on('window-all-closed', () => {
    // Windows 下关闭窗口即退出：本地数据已同步落盘，无需后台常驻。
    app.quit()
  })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })

  void app.whenReady().then(async () => {
    applyContentSecurityPolicy()
    context = await bootstrapApp(app.getPath('userData'))
    registerIpcHandlers(context)
    createWindow()
  })
}
