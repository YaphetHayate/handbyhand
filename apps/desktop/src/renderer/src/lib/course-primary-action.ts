import type { LibraryEntry, RecentLearning } from '../../../shared/schemas'
import { studyPath } from './app-paths'

export type CoursePrimaryAction =
  | { kind: 'start'; label: '开始学习'; path: string }
  | { kind: 'continue'; label: '继续学习'; path: string }

/**
 * D12：最近学习只反映 #4 写入的真实正式学习记录。
 * 记录指向的课程已不在库（例如被移除）时视同无记录，不向其他课程回退。
 */
export function resolveEffectiveRecent(
  recent: RecentLearning | null,
  library: LibraryEntry[],
): RecentLearning | null {
  if (!recent) return null
  const isCourseInLibrary = library.some(entry => entry.courseId === recent.courseId)
  return isCourseInLibrary ? recent : null
}

export function resolveCoursePrimaryAction(
  courseId: string,
  recent: RecentLearning | null,
  hasLearningRecord: (courseId: string) => boolean,
): CoursePrimaryAction {
  const hasRecordForCourse =
    recent !== null && recent.courseId === courseId && hasLearningRecord(courseId)
  if (hasRecordForCourse) {
    return {
      kind: 'continue',
      label: '继续学习',
      path: studyPath(courseId, recent.taskId ?? undefined),
    }
  }
  return { kind: 'start', label: '开始学习', path: studyPath(courseId) }
}
