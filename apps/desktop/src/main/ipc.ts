import { ipcMain } from 'electron'
import { DB_CHANNELS } from '../shared/channels'
import { IpcError, toIpcError, type IpcResult } from '../shared/errors'
import type { AppContext } from './bootstrap'
import type { IpcHandler, IpcHandlerMap } from './handler'
import { appHandlers } from './modules/app'
import { createLibraryRepository, libraryHandlers } from './modules/library'
import { createRecentRepository, recentHandlers } from './modules/recent'
import { createSettingsRepository, settingsHandlers } from './modules/settings'

function wrapHandler(handler: IpcHandler) {
  return async (_event: unknown, ...args: unknown[]): Promise<IpcResult<unknown>> => {
    try {
      return { ok: true, value: await handler(...args) }
    } catch (error) {
      return { ok: false, error: toIpcError(error) }
    }
  }
}

/** 降级模式下仍注册库依赖频道：渲染层拿到语义正确的 STORAGE_ERROR，而不是「No handler registered」。 */
function rejectAll(channels: readonly string[], message: string): IpcHandlerMap {
  const map: IpcHandlerMap = {}
  for (const channel of channels) {
    map[channel] = () => {
      throw new IpcError('STORAGE_ERROR', message)
    }
  }
  return map
}

/** 唯一 ipcMain 注册入口；两种启动模式都调用，契约完整。 */
export function registerIpcHandlers(ctx: AppContext): void {
  const { db } = ctx
  const library = db ? createLibraryRepository(db) : null
  const recent = db ? createRecentRepository(db) : null
  const settings = db ? createSettingsRepository(db) : null

  const dbHandlers =
    library && recent && settings
      ? {
          ...libraryHandlers(library),
          ...recentHandlers(recent),
          ...settingsHandlers(settings),
        }
      : rejectAll(DB_CHANNELS, ctx.bootstrapError?.message ?? '本地数据库不可用')

  const handlers: IpcHandlerMap = { ...appHandlers({ ctx, library, recent }), ...dbHandlers }

  for (const [channel, handler] of Object.entries(handlers)) {
    ipcMain.handle(channel, wrapHandler(handler))
  }
}
