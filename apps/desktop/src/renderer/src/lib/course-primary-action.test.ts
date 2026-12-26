import { describe, expect, it } from 'vitest'
import type { LibraryEntry, RecentLearning } from '../../../shared/schemas'
import {
  resolveCoursePrimaryAction,
  resolveEffectiveRecent,
} from './course-primary-action'

function entry(courseId: string, title = courseId): LibraryEntry {
  return {
    courseId,
    title,
    summary: '',
    chapterCount: 8,
    packageVersion: 1,
    contentDir: courseId,
    importedAt: '2026-12-26T10:00:00.000Z',
  }
}

const library = [entry('a', '课程 A'), entry('b', '课程 B')]

function recentFor(courseId: string, taskId: string | null = 'T1'): RecentLearning {
  return {
    courseId,
    taskId,
    taskTitle: '配置模型',
    studiedAt: '2026-12-26T12:00:00.000Z',
  }
}

const noRecords = () => false
const recordOf = (courseId: string) => (candidate: string) => candidate === courseId

describe('D12 最近学习判定', () => {
  it('无记录时返回 null，不构造伪记录', () => {
    expect(resolveEffectiveRecent(null, library)).toBeNull()
  })

  it('记录指向的课程不在库时视同无记录，不向其他课程回退', () => {
    const recent = recentFor('ghost')
    expect(resolveEffectiveRecent(recent, library)).toBeNull()
  })

  it('记录指向在库课程时原样返回', () => {
    const recent = recentFor('a')
    expect(resolveEffectiveRecent(recent, library)).toBe(recent)
  })
})

describe('课程主操作判定', () => {
  it('无记录时所有课程都是「开始学习」且路径不带任务参数（V9）', () => {
    const action = resolveCoursePrimaryAction('a', null, noRecords)
    expect(action).toEqual({ kind: 'start', label: '开始学习', path: '/study/a' })
  })

  it('有记录课程显示「继续学习」，路径带该记录的任务', () => {
    const action = resolveCoursePrimaryAction('a', recentFor('a', 'T3'), recordOf('a'))
    expect(action).toEqual({
      kind: 'continue',
      label: '继续学习',
      path: '/study/a?task=T3',
    })
  })

  it('记录任务为空时「继续学习」不带 task 参数', () => {
    const action = resolveCoursePrimaryAction('a', recentFor('a', null), recordOf('a'))
    expect(action).toEqual({ kind: 'continue', label: '继续学习', path: '/study/a' })
  })

  it('最近学习指向 A 时 B 仍是「开始学习」，不混用进度', () => {
    const recent = recentFor('a', 'T2')
    expect(resolveCoursePrimaryAction('a', recent, recordOf('b'))).toEqual({
      kind: 'start',
      label: '开始学习',
      path: '/study/a',
    })
    expect(resolveCoursePrimaryAction('b', recent, recordOf('b'))).toEqual({
      kind: 'start',
      label: '开始学习',
      path: '/study/b',
    })
  })

  it('课程名含中文与标点时路径按 encodeURIComponent 编码', () => {
    const action = resolveCoursePrimaryAction('课程:1', recentFor('课程:1', '任务:1'), () => true)
    expect(action.path).toBe('/study/%E8%AF%BE%E7%A8%8B%3A1?task=%E4%BB%BB%E5%8A%A1%3A1')
  })
})
