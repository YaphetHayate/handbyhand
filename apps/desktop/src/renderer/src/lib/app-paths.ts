/**
 * 路由常量与唯一路径构造器。
 * 「开始 / 继续学习」只经 studyPath 生成，其他模块不得自行拼字符串。
 */
export const APP_PATHS = {
  home: '/',
  library: '/library',
  settings: '/settings',
  study: '/study',
  author: '/author',
} as const

export function studyPath(courseId: string, taskId?: string | null): string {
  const base = `${APP_PATHS.study}/${encodeURIComponent(courseId)}`
  return taskId ? `${base}?task=${encodeURIComponent(taskId)}` : base
}

export function authorNewPath(): string {
  return `${APP_PATHS.author}/new`
}

export function authorPath(draftId: string): string {
  return `${APP_PATHS.author}/${encodeURIComponent(draftId)}`
}
