import { useState } from 'react'
import { getDesktop } from '../lib/desktop'
import { AlertIcon } from './icons'

export interface ErrorViewProps {
  code: string
  message: string
  /** 启动降级时已知的数据目录；IPC 完全失败时为空。 */
  dataDir?: string
}

/**
 * 启动存储失败的可恢复界面：说明原因 + 数据目录路径 + 打开目录 / 退出。
 * 不自动重建、不删除原文件（数据优先）。
 */
export function ErrorView({ code, message, dataDir }: ErrorViewProps) {
  const [actionError, setActionError] = useState<string | null>(null)

  const handleOpenDataDir = async () => {
    try {
      await getDesktop().app.openDataDir()
    } catch (error) {
      setActionError(error instanceof Error ? error.message : '无法打开数据目录')
    }
  }

  const handleQuit = async () => {
    try {
      await getDesktop().app.quit()
    } catch (error) {
      setActionError(error instanceof Error ? error.message : '无法退出应用')
    }
  }

  return (
    <div className="error-view" data-testid="error-view">
      <div className="error-panel">
        <span className="notice-icon" aria-hidden="true">
          <AlertIcon />
        </span>
        <h1 className="page-title">本地数据暂时不可用</h1>
        <p className="page-sub" data-testid="error-message">
          {message}
        </p>
        <p className="error-code" data-testid="error-code">
          错误码：{code}
        </p>
        {dataDir ? (
          <p className="path" data-testid="error-data-dir">
            {dataDir}
          </p>
        ) : null}
        <p className="about-line">
          课程与学习记录仍保存在本机，应用不会自动重建或删除数据。
        </p>
        <div className="actions">
          {dataDir ? (
            <button type="button" className="btn btn-primary" onClick={handleOpenDataDir}>
              打开数据目录
            </button>
          ) : null}
          <button type="button" className="btn" onClick={handleQuit}>
            退出
          </button>
        </div>
        {actionError ? (
          <p className="field-error" role="alert">
            {actionError}
          </p>
        ) : null}
      </div>
    </div>
  )
}
