import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import Database from 'better-sqlite3'
import { MIGRATIONS } from './migrations/index'

export type StorageStage = 'mkdir' | 'open' | 'integrity' | 'migrate'

export class StorageError extends Error {
  readonly stage: StorageStage

  constructor(stage: StorageStage, message: string, cause?: unknown) {
    super(message)
    this.name = 'StorageError'
    this.stage = stage
    if (cause !== undefined) this.cause = cause
  }
}

const DATABASE_FILE = 'app.db'

function messageOf(error: unknown): string {
  if (error instanceof Error) return error.message
  return String(error)
}

function assertIntegrity(db: Database.Database): void {
  let result: unknown
  try {
    result = db.pragma('integrity_check', { simple: true })
  } catch (error) {
    throw new StorageError('integrity', `数据库完整性检查失败：${messageOf(error)}`, error)
  }
  if (result !== 'ok') {
    throw new StorageError('integrity', `数据库完整性检查失败：${String(result)}`)
  }
}

function migrate(db: Database.Database): void {
  try {
    const current = Number(db.pragma('user_version', { simple: true }) ?? 0)
    for (const migration of MIGRATIONS) {
      if (migration.version <= current) continue
      const apply = db.transaction(() => {
        migration.up(db)
        db.pragma(`user_version = ${migration.version}`)
      })
      apply()
    }
  } catch (error) {
    if (error instanceof StorageError) throw error
    throw new StorageError('migrate', `数据库迁移失败：${messageOf(error)}`, error)
  }
}

/**
 * 打开（必要时创建）data/app.db。
 * 失败一律抛出带阶段的 StorageError，由 bootstrapApp 转成可展示的启动错误。
 */
export function openDatabase(dataDir: string): Database.Database {
  try {
    mkdirSync(dataDir, { recursive: true })
  } catch (error) {
    throw new StorageError('mkdir', `无法创建数据目录：${messageOf(error)}`, error)
  }

  let db: Database.Database
  try {
    db = new Database(join(dataDir, DATABASE_FILE))
  } catch (error) {
    throw new StorageError('open', `无法打开数据库：${messageOf(error)}`, error)
  }

  try {
    // 外键默认关闭；recent_learning 依赖 ON DELETE CASCADE 随课程移除清空。
    db.pragma('foreign_keys = ON')
    assertIntegrity(db)
    // WAL 提升本地单进程读写稳定性；放在完整性检查之后，避免损坏库被静默改写。
    db.pragma('journal_mode = WAL')
    migrate(db)
    return db
  } catch (error) {
    db.close()
    if (error instanceof StorageError) throw error
    throw new StorageError('open', `初始化数据库失败：${messageOf(error)}`, error)
  }
}
