import type Database from 'better-sqlite3'
import { RECENT_CHANNELS } from '../../shared/channels'
import { IpcError } from '../../shared/errors'
import {
  courseIdSchema,
  recentLearningSchema,
  type RecentLearning,
} from '../../shared/schemas'
import type { IpcHandlerMap } from '../handler'

interface RecentRow {
  course_id: string
  task_id: string | null
  task_title: string
  studied_at: string
}

export interface RecentRepository {
  get(): RecentLearning | null
  /** 唯一调用方是 #4 的正式学习；调用前必须已确认课程在库。 */
  record(input: RecentLearning): void
  clear(courseId?: string): void
}

export function createRecentRepository(db: Database.Database): RecentRepository {
  const selectOne = db.prepare('SELECT * FROM recent_learning WHERE id = 1')
  const selectCourse = db.prepare('SELECT 1 AS hit FROM library WHERE course_id = ?')
  const upsert = db.prepare(
    `INSERT INTO recent_learning (id, course_id, task_id, task_title, studied_at)
     VALUES (1, @courseId, @taskId, @taskTitle, @studiedAt)
     ON CONFLICT(id) DO UPDATE SET
      course_id = excluded.course_id,
      task_id = excluded.task_id,
      task_title = excluded.task_title,
      studied_at = excluded.studied_at`,
  )
  const deleteAll = db.prepare('DELETE FROM recent_learning')
  const deleteByCourse = db.prepare('DELETE FROM recent_learning WHERE course_id = ?')

  return {
    get() {
      const row = selectOne.get() as RecentRow | undefined
      if (!row) return null
      return {
        courseId: row.course_id,
        taskId: row.task_id,
        taskTitle: row.task_title,
        studiedAt: row.studied_at,
      }
    },
    record(input) {
      const courseExists = selectCourse.get(input.courseId) !== undefined
      if (!courseExists) {
        throw new IpcError(
          'RECENT_COURSE_NOT_FOUND',
          `课程 ${input.courseId} 不在课程库中，未写入最近学习`,
        )
      }
      upsert.run(input)
    },
    clear(courseId) {
      if (courseId === undefined) deleteAll.run()
      else deleteByCourse.run(courseId)
    },
  }
}

export function recentHandlers(repo: RecentRepository): IpcHandlerMap {
  return {
    [RECENT_CHANNELS.get]: () => repo.get(),
    [RECENT_CHANNELS.record]: input => {
      repo.record(recentLearningSchema.parse(input))
    },
    [RECENT_CHANNELS.clear]: courseId => {
      repo.clear(courseId === undefined || courseId === null ? undefined : courseIdSchema.parse(courseId))
    },
  }
}
