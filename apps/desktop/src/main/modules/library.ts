import type Database from 'better-sqlite3'
import { LIBRARY_CHANNELS } from '../../shared/channels'
import { IpcError } from '../../shared/errors'
import {
  courseIdSchema,
  libraryRegisterSchema,
  type LibraryEntry,
  type LibraryRegisterInput,
} from '../../shared/schemas'
import type { IpcHandlerMap } from '../handler'

interface LibraryRow {
  course_id: string
  title: string
  summary: string
  chapter_count: number
  package_version: number
  content_dir: string
  imported_at: string
}

function toEntry(row: LibraryRow): LibraryEntry {
  return {
    courseId: row.course_id,
    title: row.title,
    summary: row.summary,
    chapterCount: row.chapter_count,
    packageVersion: row.package_version,
    contentDir: row.content_dir,
    importedAt: row.imported_at,
  }
}

export interface LibraryRepository {
  list(): LibraryEntry[]
  get(courseId: string): LibraryEntry | null
  register(input: LibraryRegisterInput): LibraryEntry
  remove(courseId: string): void
}

export function createLibraryRepository(db: Database.Database): LibraryRepository {
  const selectAll = db.prepare('SELECT * FROM library ORDER BY imported_at DESC, title ASC')
  const selectOne = db.prepare('SELECT * FROM library WHERE course_id = ?')
  const insert = db.prepare(
    `INSERT INTO library
      (course_id, title, summary, chapter_count, package_version, content_dir, imported_at)
     VALUES
      (@courseId, @title, @summary, @chapterCount, @packageVersion, @contentDir, @importedAt)`,
  )
  const deleteOne = db.prepare('DELETE FROM library WHERE course_id = ?')

  return {
    list() {
      return (selectAll.all() as LibraryRow[]).map(toEntry)
    },
    get(courseId) {
      const row = selectOne.get(courseId) as LibraryRow | undefined
      return row ? toEntry(row) : null
    },
    register(input) {
      const importedAt = new Date().toISOString()
      try {
        insert.run({ ...input, importedAt })
      } catch (error) {
        const { code } = error as { code?: string }
        if (code === 'SQLITE_CONSTRAINT_PRIMARYKEY') {
          throw new IpcError('LIBRARY_COURSE_EXISTS', `课程 ${input.courseId} 已在库中`)
        }
        throw error
      }
      return { ...input, importedAt }
    },
    remove(courseId) {
      const result = deleteOne.run(courseId)
      if (result.changes === 0) {
        throw new IpcError('LIBRARY_COURSE_NOT_FOUND', `课程 ${courseId} 不在课程库中`)
      }
    },
  }
}

export function libraryHandlers(repo: LibraryRepository): IpcHandlerMap {
  return {
    [LIBRARY_CHANNELS.list]: () => repo.list(),
    [LIBRARY_CHANNELS.get]: courseId => repo.get(courseIdSchema.parse(courseId)),
    [LIBRARY_CHANNELS.register]: input =>
      repo.register(libraryRegisterSchema.parse(input)),
    [LIBRARY_CHANNELS.remove]: courseId => {
      repo.remove(courseIdSchema.parse(courseId))
    },
  }
}
