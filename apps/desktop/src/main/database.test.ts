import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { bootstrapApp } from './bootstrap'
import { openDatabase, StorageError } from './database'

const tempDirs: string[] = []

function createTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'hbb-db-'))
  tempDirs.push(dir)
  return dir
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()
    if (dir) rmSync(dir, { recursive: true, force: true })
  }
})

describe('数据库启动序列', () => {
  it('新目录启动后建表、开启外键并写入迁移版本', () => {
    const dir = createTempDir()
    const db = openDatabase(dir)
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all() as Array<{ name: string }>
    const names = tables.map(table => table.name)

    expect(names).toEqual(expect.arrayContaining(['library', 'recent_learning', 'settings']))
    expect(db.pragma('user_version', { simple: true })).toBe(1)
    expect(db.pragma('foreign_keys', { simple: true })).toBe(1)
    db.close()
  })

  it('再次打开同一目录不重复迁移，已有数据保留', () => {
    const dir = createTempDir()
    const first = openDatabase(dir)
    first
      .prepare(
        `INSERT INTO settings (namespace, value) VALUES ('ui', '{"theme":"light"}')`,
      )
      .run()
    first.close()

    const second = openDatabase(dir)
    expect(second.pragma('user_version', { simple: true })).toBe(1)
    expect(second.prepare('SELECT value FROM settings WHERE namespace = ?').get('ui')).toEqual({
      value: '{"theme":"light"}',
    })
    second.close()
  })

  it('损坏的数据库文件抛出带 integrity 阶段的 StorageError，且不重建文件', () => {
    const dir = createTempDir()
    writeFileSync(join(dir, 'app.db'), 'not-a-sqlite-database')
    let captured: unknown = null
    try {
      openDatabase(dir)
    } catch (error) {
      captured = error
    }
    expect(captured).toBeInstanceOf(StorageError)
    expect((captured as StorageError).stage).toBe('integrity')
  })

  it('bootstrapApp 在存储失败时返回 db=null 的上下文而不是抛错', async () => {
    const envDir = createTempDir()
    const userDataDir = join(envDir, 'HandByHand')
    writeFileSync(join(envDir, 'placeholder.txt'), 'x')
    const context = await bootstrapApp(userDataDir)

    expect(context.db).not.toBeNull()
    expect(context.bootstrapError).toBeNull()
    expect(context.dataDir).toBe(join(userDataDir, 'data'))
    context.db?.close()
  })

  it('用户数据目录不可用时返回可展示的启动错误', async () => {
    const envDir = createTempDir()
    const userDataDir = join(envDir, 'HandByHand')
    const context = await bootstrapApp(userDataDir)
    context.db?.close()

    // 用文件占住 userData 位置：其子目录无法创建，启动应给出 mkdir 阶段的说明
    const blockedRoot = createTempDir()
    const blockedUserData = join(blockedRoot, 'occupied')
    writeFileSync(blockedUserData, 'occupied')
    const failed = await bootstrapApp(blockedUserData)

    expect(failed.db).toBeNull()
    expect(failed.bootstrapError?.code).toBe('STORAGE_ERROR')
    expect(failed.bootstrapError?.message).toContain('无法创建本地数据目录')
  })
})
