import Database from 'better-sqlite3'
import { MIGRATIONS } from './migrations'

/** 单测专用：内存库按与生产相同的迁移顺序建表（不读写磁盘）。 */
export function createTestDatabase(): Database.Database {
  const db = new Database(':memory:')
  db.pragma('foreign_keys = ON')
  for (const migration of MIGRATIONS) {
    migration.up(db)
    db.pragma(`user_version = ${migration.version}`)
  }
  return db
}
