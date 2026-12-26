import type Database from 'better-sqlite3'

export interface Migration {
  version: number
  up(db: Database.Database): void
}

export const V1_SCHEMA = `
CREATE TABLE library (
  course_id       TEXT PRIMARY KEY,
  title           TEXT NOT NULL,
  summary         TEXT NOT NULL DEFAULT '',
  chapter_count   INTEGER NOT NULL DEFAULT 0,
  package_version INTEGER NOT NULL,
  content_dir     TEXT NOT NULL,
  imported_at     TEXT NOT NULL
);

CREATE TABLE recent_learning (
  id          INTEGER PRIMARY KEY CHECK (id = 1),
  course_id   TEXT NOT NULL REFERENCES library(course_id) ON DELETE CASCADE,
  task_id     TEXT,
  task_title  TEXT NOT NULL,
  studied_at  TEXT NOT NULL
);

CREATE TABLE settings (
  namespace TEXT PRIMARY KEY,
  value     TEXT NOT NULL
);
`

/**
 * v1：课程库索引、最近学习单指针、设置命名空间。
 * 迁移只追加——后续任务新增进度表 / 草稿表时各自新增 v2、v3，不改本文件。
 */
export const v1: Migration = {
  version: 1,
  up(db) {
    db.exec(V1_SCHEMA)
  },
}
