import { app, shell } from 'electron'
import { APP_CHANNELS } from '../../shared/channels'
import type { AppInfo, BootstrapPayload } from '../../shared/api'
import { IpcError, toIpcError } from '../../shared/errors'
import type { AppContext } from '../bootstrap'
import type { IpcHandlerMap } from '../handler'
import type { LibraryRepository } from './library'
import type { RecentRepository } from './recent'

export interface AppHandlerDeps {
  ctx: AppContext
  /** 启动降级时为 null：app.* 仍真实可用，库数据返回空。 */
  library: LibraryRepository | null
  recent: RecentRepository | null
}

export function getAppInfo(ctx: AppContext): AppInfo {
  return {
    version: app.getVersion(),
    dataDir: ctx.dataDir,
    userDataDir: ctx.userDataDir,
    platform: 'win32',
  }
}

export function buildBootstrapPayload(deps: AppHandlerDeps): BootstrapPayload {
  const { ctx, library, recent } = deps
  const appInfo = getAppInfo(ctx)
  if (!ctx.db || !library || !recent) {
    return {
      status: 'error',
      appInfo,
      library: [],
      recent: null,
      error: {
        code: 'STORAGE_ERROR',
        message: ctx.bootstrapError?.message ?? '本地数据库不可用',
      },
    }
  }
  try {
    return {
      status: 'ready',
      appInfo,
      library: library.list(),
      recent: recent.get(),
      error: null,
    }
  } catch (error) {
    const payloadError = toIpcError(error)
    return {
      status: 'error',
      appInfo,
      library: [],
      recent: null,
      error: { code: payloadError.code, message: payloadError.message },
    }
  }
}

export function appHandlers(deps: AppHandlerDeps): IpcHandlerMap {
  return {
    [APP_CHANNELS.bootstrap]: () => buildBootstrapPayload(deps),
    [APP_CHANNELS.getInfo]: () => getAppInfo(deps.ctx),
    [APP_CHANNELS.openDataDir]: async () => {
      const failureReason = await shell.openPath(deps.ctx.dataDir)
      if (failureReason) {
        throw new IpcError('STORAGE_ERROR', `无法打开数据目录：${failureReason}`)
      }
    },
    [APP_CHANNELS.quit]: () => {
      app.quit()
    },
  }
}
