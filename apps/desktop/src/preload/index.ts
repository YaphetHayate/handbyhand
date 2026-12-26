import { contextBridge, ipcRenderer } from 'electron'
import type { DesktopApi } from '../shared/api'
import {
  APP_CHANNELS,
  LIBRARY_CHANNELS,
  RECENT_CHANNELS,
  SETTINGS_CHANNELS,
} from '../shared/channels'
import { IpcError, type IpcResult } from '../shared/errors'

async function invoke<T>(channel: string, ...args: unknown[]): Promise<T> {
  const result = (await ipcRenderer.invoke(channel, ...args)) as IpcResult<T>
  if (result.ok) return result.value
  throw new IpcError(result.error.code, result.error.message)
}

const api: DesktopApi = {
  app: {
    bootstrap: () => invoke(APP_CHANNELS.bootstrap),
    getInfo: () => invoke(APP_CHANNELS.getInfo),
    openDataDir: () => invoke(APP_CHANNELS.openDataDir),
    quit: () => invoke(APP_CHANNELS.quit),
  },
  library: {
    list: () => invoke(LIBRARY_CHANNELS.list),
    get: courseId => invoke(LIBRARY_CHANNELS.get, courseId),
    register: input => invoke(LIBRARY_CHANNELS.register, input),
    remove: courseId => invoke(LIBRARY_CHANNELS.remove, courseId),
  },
  recent: {
    get: () => invoke(RECENT_CHANNELS.get),
    record: input => invoke(RECENT_CHANNELS.record, input),
    clear: courseId => invoke(RECENT_CHANNELS.clear, courseId),
  },
  settings: {
    get: namespace => invoke(SETTINGS_CHANNELS.get, namespace),
    set: (namespace, value) => invoke(SETTINGS_CHANNELS.set, namespace, value),
  },
}

contextBridge.exposeInMainWorld('desktop', api)
