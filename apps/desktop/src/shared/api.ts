import type { IpcErrorCode } from './errors'
import type { LibraryEntry, LibraryRegisterInput, RecentLearning } from './schemas'

/** 应用信息：不依赖数据库，启动降级时仍可用。 */
export interface AppInfo {
  version: string
  dataDir: string
  userDataDir: string
  platform: 'win32'
}

export type BootstrapStatus = 'ready' | 'error'

/** 启动载荷：error 时 library 为空、recent 为 null，绝不构造伪记录。 */
export interface BootstrapPayload {
  status: BootstrapStatus
  appInfo: AppInfo
  library: LibraryEntry[]
  recent: RecentLearning | null
  error: { code: IpcErrorCode; message: string } | null
}

/**
 * 预加载暴露给渲染层的唯一桌面 API。
 * 每个方法在 ready 与 error 两种启动模式下都有已注册的处理器。
 */
export interface DesktopApi {
  app: {
    bootstrap(): Promise<BootstrapPayload>
    getInfo(): Promise<AppInfo>
    openDataDir(): Promise<void>
    quit(): Promise<void>
  }
  library: {
    list(): Promise<LibraryEntry[]>
    get(courseId: string): Promise<LibraryEntry | null>
    register(input: LibraryRegisterInput): Promise<LibraryEntry>
    remove(courseId: string): Promise<void>
  }
  recent: {
    get(): Promise<RecentLearning | null>
    record(input: RecentLearning): Promise<void>
    clear(courseId?: string): Promise<void>
  }
  settings: {
    get<T = unknown>(namespace: string): Promise<T | undefined>
    set<T = unknown>(namespace: string, value: T): Promise<void>
  }
}
