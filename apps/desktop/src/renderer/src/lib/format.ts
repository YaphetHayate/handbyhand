import type { LibraryEntry } from '../../../shared/schemas'

const MINUTES_PER_DAY = 24 * 60
const MS_PER_DAY = MINUTES_PER_DAY * 60 * 1000

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

function startOfLocalDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

/** 最近学习的本机时间表达：今天 / 昨天 / 具体日期，避免显示「尚未开始」之类伪记录。 */
export function formatStudiedAt(isoTimestamp: string, now: number = Date.now()): string {
  const studiedAt = new Date(isoTimestamp)
  if (Number.isNaN(studiedAt.getTime())) return ''
  const clock = `${pad2(studiedAt.getHours())}:${pad2(studiedAt.getMinutes())}`
  const dayDistance = Math.round(
    (startOfLocalDay(new Date(now)) - startOfLocalDay(studiedAt)) / MS_PER_DAY,
  )
  if (dayDistance === 0) return `今天 ${clock}`
  if (dayDistance === 1) return `昨天 ${clock}`
  return `${studiedAt.getFullYear()}-${pad2(studiedAt.getMonth() + 1)}-${pad2(studiedAt.getDate())} ${clock}`
}

/** 课程规模只陈述已知字段（章节数），不虚构任务数与进度。 */
export function formatCourseScale(entry: LibraryEntry): string {
  return `${entry.chapterCount} 章`
}
