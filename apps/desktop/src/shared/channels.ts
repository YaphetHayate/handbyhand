/**
 * IPC 频道名：主进程与预加载共用，渲染层不直接拼接字符串。
 * 频道按域分组，便于降级模式下一次性拒绝全部「库依赖频道」。
 */
export const APP_CHANNELS = {
  bootstrap: 'app:bootstrap',
  getInfo: 'app:get-info',
  openDataDir: 'app:open-data-dir',
  quit: 'app:quit',
} as const

export const LIBRARY_CHANNELS = {
  list: 'library:list',
  get: 'library:get',
  register: 'library:register',
  remove: 'library:remove',
} as const

export const RECENT_CHANNELS = {
  get: 'recent:get',
  record: 'recent:record',
  clear: 'recent:clear',
} as const

export const SETTINGS_CHANNELS = {
  get: 'settings:get',
  set: 'settings:set',
} as const

/** 全部依赖数据库的频道；启动降级（db 为 null）时统一拒绝 STORAGE_ERROR。 */
export const DB_CHANNELS: readonly string[] = [
  LIBRARY_CHANNELS.list,
  LIBRARY_CHANNELS.get,
  LIBRARY_CHANNELS.register,
  LIBRARY_CHANNELS.remove,
  RECENT_CHANNELS.get,
  RECENT_CHANNELS.record,
  RECENT_CHANNELS.clear,
  SETTINGS_CHANNELS.get,
  SETTINGS_CHANNELS.set,
]
