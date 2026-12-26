import { ZodError } from 'zod'

/** 跨 IPC 的错误码：渲染层按 code 分支，不解析 message 文本。 */
export type IpcErrorCode =
  | 'VALIDATION_FAILED'
  | 'LIBRARY_COURSE_EXISTS'
  | 'LIBRARY_COURSE_NOT_FOUND'
  | 'RECENT_COURSE_NOT_FOUND'
  | 'STORAGE_ERROR'
  | 'UNKNOWN_ERROR'

export interface IpcErrorPayload {
  code: IpcErrorCode
  message: string
}

/** IPC 边界上的值返回形态：异常不跨 IPC 透传（Electron 只会保留 message）。 */
export type IpcResult<T> = { ok: true; value: T } | { ok: false; error: IpcErrorPayload }

export class IpcError extends Error {
  readonly code: IpcErrorCode

  constructor(code: IpcErrorCode, message: string) {
    super(message)
    this.name = 'IpcError'
    this.code = code
  }
}

const MAX_MESSAGE_LENGTH = 200

function truncate(message: string): string {
  return message.length > MAX_MESSAGE_LENGTH ? `${message.slice(0, MAX_MESSAGE_LENGTH)}…` : message
}

function hasSqliteOrFileSystemCode(error: object): boolean {
  const { code, errno } = error as { code?: unknown; errno?: unknown }
  const hasSqliteCode = typeof code === 'string' && code.startsWith('SQLITE_')
  return hasSqliteCode || typeof errno === 'number'
}

/** 归一规则（主进程 wrapHandler 内统一调用）：zod 校验、业务错误、存储错误、未知错误。 */
export function toIpcError(error: unknown): IpcErrorPayload {
  if (error instanceof ZodError) {
    const issue = error.issues[0]
    if (!issue) return { code: 'VALIDATION_FAILED', message: '入参校验失败' }
    const field = issue.path.join('.')
    return {
      code: 'VALIDATION_FAILED',
      message: field ? `${field}: ${issue.message}` : issue.message,
    }
  }
  if (error instanceof IpcError) return { code: error.code, message: error.message }
  if (error instanceof Error) {
    if (hasSqliteOrFileSystemCode(error)) {
      return { code: 'STORAGE_ERROR', message: truncate(error.message) }
    }
    return { code: 'UNKNOWN_ERROR', message: truncate(error.message) }
  }
  return { code: 'UNKNOWN_ERROR', message: '发生了未知错误' }
}
