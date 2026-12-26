import { describe, expect, it } from 'vitest'
import { LIBRARY_CHANNELS, RECENT_CHANNELS } from '../../shared/channels'
import { toIpcError } from '../../shared/errors'
import type { LibraryRegisterInput } from '../../shared/schemas'
import { createLibraryRepository, libraryHandlers } from './library'
import { createRecentRepository, recentHandlers } from './recent'
import { createTestDatabase } from '../test-database'

function sampleCourse(overrides: Partial<LibraryRegisterInput> = {}): LibraryRegisterInput {
  return {
    courseId: 'agent-dev-101',
    title: 'Agent 开发示范课',
    summary: '从环境准备开始完成一个可运行的 Agent 项目',
    chapterCount: 8,
    packageVersion: 1,
    contentDir: 'agent-dev-101',
    ...overrides,
  }
}

async function captureIpcError(run: () => unknown) {
  try {
    await run()
  } catch (error) {
    return toIpcError(error)
  }
  throw new Error('预期抛出错误，但调用成功')
}

describe('课程库仓储', () => {
  it('登记后返回带 importedAt 的条目，并按导入时间倒序、标题升序列出', () => {
    const db = createTestDatabase()
    const repo = createLibraryRepository(db)
    const earlier = repo.register(sampleCourse({ courseId: 'a', title: 'A 课程' }))
    const later = repo.register(sampleCourse({ courseId: 'b', title: 'B 课程' }))

    expect(earlier.importedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    db.prepare('UPDATE library SET imported_at = ? WHERE course_id = ?').run(
      '2026-12-25T10:00:00.000Z',
      'a',
    )
    db.prepare('UPDATE library SET imported_at = ? WHERE course_id = ?').run(
      '2026-12-26T10:00:00.000Z',
      'b',
    )

    expect(repo.list().map(entry => entry.courseId)).toEqual(['b', 'a'])
    expect(later.courseId).toBe('b')
  })

  it('同 courseId 重复登记被拒绝为 LIBRARY_COURSE_EXISTS', async () => {
    const repo = createLibraryRepository(createTestDatabase())
    const handlers = libraryHandlers(repo)
    await handlers[LIBRARY_CHANNELS.register](sampleCourse())

    const error = await captureIpcError(() => handlers[LIBRARY_CHANNELS.register](sampleCourse()))
    expect(error.code).toBe('LIBRARY_COURSE_EXISTS')
    expect(error.message).toContain('agent-dev-101')
  })

  it('空标题与非法 contentDir 返回 VALIDATION_FAILED 且不写入', async () => {
    const repo = createLibraryRepository(createTestDatabase())
    const handlers = libraryHandlers(repo)

    const emptyTitle = await captureIpcError(() =>
      handlers[LIBRARY_CHANNELS.register](sampleCourse({ title: '   ' })),
    )
    expect(emptyTitle.code).toBe('VALIDATION_FAILED')
    expect(emptyTitle.message).toContain('title')

    const badDir = await captureIpcError(() =>
      handlers[LIBRARY_CHANNELS.register](sampleCourse({ contentDir: '../escape' })),
    )
    expect(badDir.code).toBe('VALIDATION_FAILED')
    expect(repo.list()).toHaveLength(0)
  })

  it('移除不存在的课程返回 LIBRARY_COURSE_NOT_FOUND', async () => {
    const handlers = libraryHandlers(createLibraryRepository(createTestDatabase()))
    const error = await captureIpcError(() => handlers[LIBRARY_CHANNELS.remove]('ghost'))
    expect(error.code).toBe('LIBRARY_COURSE_NOT_FOUND')
  })

  it('移除课程时级联清空指向它的最近学习，其他课程不受影响', async () => {
    const db = createTestDatabase()
    const library = createLibraryRepository(db)
    const recent = createRecentRepository(db)
    library.register(sampleCourse({ courseId: 'a', title: '课程 A' }))
    library.register(sampleCourse({ courseId: 'b', title: '课程 B' }))

    recent.record({
      courseId: 'a',
      taskId: 'T2',
      taskTitle: '配置模型',
      studiedAt: '2026-12-26T12:05:00.000Z',
    })
    expect(recent.get()?.courseId).toBe('a')

    library.remove('a')
    expect(library.list().map(entry => entry.courseId)).toEqual(['b'])
    expect(recent.get()).toBeNull()
  })
})

describe('最近学习仓储', () => {
  function setup() {
    const db = createTestDatabase()
    const library = createLibraryRepository(db)
    library.register(sampleCourse({ courseId: 'a', title: '课程 A' }))
    library.register(sampleCourse({ courseId: 'b', title: '课程 B' }))
    return { db, library, recent: createRecentRepository(db) }
  }

  it('写入全库唯一指针，后写覆盖前写', () => {
    const { recent } = setup()
    recent.record({ courseId: 'a', taskId: 'T1', taskTitle: '任务一', studiedAt: '2026-12-26T10:00:00.000Z' })
    recent.record({ courseId: 'b', taskId: 'T2', taskTitle: '任务二', studiedAt: '2026-12-26T11:00:00.000Z' })

    expect(recent.get()).toEqual({
      courseId: 'b',
      taskId: 'T2',
      taskTitle: '任务二',
      studiedAt: '2026-12-26T11:00:00.000Z',
    })
  })

  it('课程不在库时拒绝 RECENT_COURSE_NOT_FOUND 且旧指针保持不变', async () => {
    const { recent } = setup()
    const handlers = recentHandlers(recent)
    recent.record({ courseId: 'a', taskId: 'T1', taskTitle: '任务一', studiedAt: '2026-12-26T10:00:00.000Z' })

    const error = await captureIpcError(() =>
      handlers[RECENT_CHANNELS.record]({
        courseId: 'ghost',
        taskId: 'X1',
        taskTitle: '幽灵任务',
        studiedAt: '2026-12-26T11:00:00.000Z',
      }),
    )

    expect(error.code).toBe('RECENT_COURSE_NOT_FOUND')
    expect(recent.get()?.courseId).toBe('a')
  })

  it('非法时间格式拒绝 VALIDATION_FAILED 且不覆写旧记录', async () => {
    const { recent } = setup()
    const handlers = recentHandlers(recent)
    recent.record({ courseId: 'a', taskId: 'T1', taskTitle: '任务一', studiedAt: '2026-12-26T10:00:00.000Z' })

    const error = await captureIpcError(() =>
      handlers[RECENT_CHANNELS.record]({
        courseId: 'b',
        taskId: 'T2',
        taskTitle: '任务二',
        studiedAt: '昨天',
      }),
    )

    expect(error.code).toBe('VALIDATION_FAILED')
    expect(recent.get()?.courseId).toBe('a')
  })

  it('带 courseId 的清空只对指向该课程的记录生效', () => {
    const { recent } = setup()
    recent.record({ courseId: 'a', taskId: 'T1', taskTitle: '任务一', studiedAt: '2026-12-26T10:00:00.000Z' })

    recent.clear('b')
    expect(recent.get()?.courseId).toBe('a')

    recent.clear('a')
    expect(recent.get()).toBeNull()
  })
})
