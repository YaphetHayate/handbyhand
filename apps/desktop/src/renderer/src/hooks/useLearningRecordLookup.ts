import { useCallback } from 'react'
import type { RecentLearning } from '../../../shared/schemas'

export type LearningRecordLookup = (courseId: string) => boolean

/**
 * 「这门课是否有学习记录」的唯一判定入口。
 * S1 只有单指针，等价于「最近学习指向这门课」；#4 交付按课程存储的进度后，
 * 仅需替换本 hook 的实现（改为查询进度存储），调用方不变。
 */
export function useLearningRecordLookup(recent: RecentLearning | null): LearningRecordLookup {
  return useCallback(
    (courseId: string) => recent !== null && recent.courseId === courseId,
    [recent],
  )
}
