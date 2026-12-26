import type Database from 'better-sqlite3'
import { SETTINGS_CHANNELS } from '../../shared/channels'
import { IpcError } from '../../shared/errors'
import { settingsNamespaceSchema } from '../../shared/schemas'
import type { IpcHandlerMap } from '../handler'

interface SettingsRow {
  value: string
}

export interface SettingsRepository {
  get(namespace: string): unknown
  set(namespace: string, value: unknown): void
}

/** 设置按命名空间隔离存储为 JSON 文本；加密与脱敏由各命名空间的负责人（如 #2）决定。 */
export function createSettingsRepository(db: Database.Database): SettingsRepository {
  const selectOne = db.prepare('SELECT value FROM settings WHERE namespace = ?')
  const upsert = db.prepare(
    `INSERT INTO settings (namespace, value) VALUES (?, ?)
     ON CONFLICT(namespace) DO UPDATE SET value = excluded.value`,
  )

  return {
    get(namespace) {
      const row = selectOne.get(namespace) as SettingsRow | undefined
      if (!row) return undefined
      try {
        return JSON.parse(row.value) as unknown
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error)
        throw new IpcError('STORAGE_ERROR', `设置项 ${namespace} 数据损坏：${detail}`)
      }
    },
    set(namespace, value) {
      let serialized: string | undefined
      try {
        serialized = JSON.stringify(value)
      } catch {
        throw new IpcError('VALIDATION_FAILED', `${namespace}: 值必须可序列化为 JSON`)
      }
      if (serialized === undefined) {
        throw new IpcError('VALIDATION_FAILED', `${namespace}: 值必须可序列化为 JSON`)
      }
      upsert.run(namespace, serialized)
    },
  }
}

export function settingsHandlers(repo: SettingsRepository): IpcHandlerMap {
  return {
    [SETTINGS_CHANNELS.get]: namespace => repo.get(settingsNamespaceSchema.parse(namespace)),
    [SETTINGS_CHANNELS.set]: (namespace, value) => {
      repo.set(settingsNamespaceSchema.parse(namespace), value)
    },
  }
}
