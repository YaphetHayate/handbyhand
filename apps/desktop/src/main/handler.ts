/** 主进程 handler 形态：入参一律 unknown，边界内 zod 校验。 */
export type IpcHandler = (...args: unknown[]) => unknown
export type IpcHandlerMap = Record<string, IpcHandler>
