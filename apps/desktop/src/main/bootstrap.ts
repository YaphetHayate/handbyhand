import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import type Database from 'better-sqlite3'
import { openDatabase, StorageError, type StorageStage } from './database'

export interface BootstrapError {
  code: 'STORAGE_ERROR'
  message: string
  dataDir: string
  cause?: string
}

export interface AppContext {
  dataDir: string
  userDataDir: string
  /** 启动失败时为 null；此时库依赖频道统一拒绝 STORAGE_ERROR。 */
  db: Database.Database | null
  bootstrapError: BootstrapError | null
}

/** 数据边界：app.db 与课程包、实践项目、日志各自在 userData 下分目录存放。 */
const STORAGE_SUBDIRS = ['data', 'courses', 'projects', 'logs'] as const

const STAGE_TEXT: Record<StorageStage, string> = {
  mkdir: '无法创建本地数据目录',
  open: '无法打开本地数据库',
  integrity: '本地数据库完整性检查失败',
  migrate: '本地数据库升级失败',
}

const MAX_CAUSE_LENGTH = 300

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/** 创建数据边界目录；失败统一归为 mkdir 阶段，界面提示「无法创建本地数据目录」。 */
function ensureStorageLayout(userDataDir: string): void {
  try {
    mkdirSync(userDataDir, { recursive: true })
    for (const subdir of STORAGE_SUBDIRS) {
      mkdirSync(join(userDataDir, subdir), { recursive: true })
    }
  } catch (error) {
    throw new StorageError('mkdir', `无法创建本地数据目录：${messageOf(error)}`, error)
  }
}

function describeCause(error: unknown): string | undefined {
  const raw = messageOf(error)
  if (!raw) return undefined
  return raw.length > MAX_CAUSE_LENGTH ? `${raw.slice(0, MAX_CAUSE_LENGTH)}…` : raw
}

function toBootstrapError(error: unknown, dataDir: string): BootstrapError {
  const isStorage = error instanceof StorageError
  const stage: StorageStage = isStorage ? error.stage : 'open'
  const headline = STAGE_TEXT[stage]
  const detail = isStorage ? '' : '。原文件未被修改，可打开数据目录排查'
  const lastCause = error instanceof StorageError ? describeCause(error.cause) : describeCause(error)
  const bootstrapError: BootstrapError = {
    code: 'STORAGE_ERROR',
    message: `${headline}${detail}。课程与学习记录仍保存在本机，未做任何重建。`,
    dataDir,
  }
  if (lastCause) bootstrapError.cause = lastCause
  return bootstrapError
}

/**
 * 启动序列：建目录 → 打开数据库（WAL / 外键 / 完整性检查）→ 迁移。
 * 永不 reject：失败时返回 db=null 的上下文，由界面显示可恢复的错误说明。
 */
export async function bootstrapApp(userDataDir: string): Promise<AppContext> {
  const dataDir = join(userDataDir, 'data')
  try {
    ensureStorageLayout(userDataDir)
    const db = openDatabase(dataDir)
    return { dataDir, userDataDir, db, bootstrapError: null }
  } catch (error) {
    return { dataDir, userDataDir, db: null, bootstrapError: toBootstrapError(error, dataDir) }
  }
}
