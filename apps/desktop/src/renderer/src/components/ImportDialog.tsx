import { useEffect, useRef, useState } from 'react'
import { AlertIcon, CloseIcon, FileArchiveIcon } from './icons'

/** #3 的课程包后端注入点：选择文件、校验完整性、读取授权要求、复制内容并登记入课程库。 */
export interface ImportBackend {
  inspect: () => Promise<ImportInspectResult>
  run: () => Promise<ImportRunResult>
}

export type ImportInspectResult =
  | { status: 'unavailable'; message: string }
  | { status: 'ready'; courseTitle: string; summary: string; permissions: string[] }
  | { status: 'failed'; message: string }

export type ImportRunResult =
  | { status: 'imported'; title: string }
  | { status: 'denied' }
  | { status: 'failed'; message: string }

type ImportPhase = 'idle' | 'validating' | 'unavailable' | 'ready' | 'importing' | 'failed'

/** #1 的默认后端：课程包读取与授权执行归 #3，当前只给出明确的不可用说明。 */
const unavailableBackend: ImportBackend = {
  async inspect() {
    return {
      status: 'unavailable',
      message: '导入功能由课程包模块提供，当前版本还不能读取课程包。',
    }
  },
  async run() {
    return { status: 'failed', message: '课程包导入尚未接入。' }
  },
}

const VALIDATION_DELAY_MS = 700

export interface ImportDialogProps {
  open: boolean
  onClose: () => void
  onDenied: () => void
  onImported: (title: string) => void
  backend?: ImportBackend
}

/**
 * 导入课程包弹窗壳（UX §3.2 状态机宿主）。
 * S1 默认后端为「不可用」；#3 注入 ImportBackend 后即获得校验 / 权限 / 导入中 / 失败全套状态。
 */
export function ImportDialog({ open, onClose, onDenied, onImported, backend }: ImportDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const backendRef = useRef<ImportBackend>(backend ?? unavailableBackend)
  backendRef.current = backend ?? unavailableBackend

  const [phase, setPhase] = useState<ImportPhase>('idle')
  const [message, setMessage] = useState('')
  const [inspection, setInspection] = useState<Extract<ImportInspectResult, { status: 'ready' }> | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  useEffect(() => {
    if (!open) {
      setPhase('idle')
      setInspection(null)
      setMessage('')
      return
    }
    let isCancelled = false
    setPhase('validating')
    setInspection(null)
    const timer = window.setTimeout(() => {
      void backendRef
        .current
        .inspect()
        .then(result => {
          if (isCancelled) return
          if (result.status === 'unavailable') {
            setMessage(result.message)
            setPhase('unavailable')
          } else if (result.status === 'failed') {
            setMessage(result.message)
            setPhase('failed')
          } else {
            setInspection(result)
            setPhase('ready')
          }
        })
        .catch(error => {
          if (isCancelled) return
          setMessage(error instanceof Error ? error.message : '课程包校验失败')
          setPhase('failed')
        })
    }, VALIDATION_DELAY_MS)
    return () => {
      isCancelled = true
      window.clearTimeout(timer)
    }
  }, [open])

  const handleDeny = () => {
    onClose()
    onDenied()
  }

  const handleAllow = async () => {
    setPhase('importing')
    try {
      const result = await backendRef.current.run()
      if (result.status === 'imported') {
        onClose()
        onImported(result.title)
        return
      }
      if (result.status === 'denied') {
        onClose()
        onDenied()
        return
      }
      setMessage(result.message)
      setPhase('failed')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '导入失败，请重试')
      setPhase('failed')
    }
  }

  const revalidate = () => {
    // 触发一次重新校验：关闭再打开由调用方控制，这里直接重置状态并复用校验流程。
    setPhase('validating')
    setInspection(null)
    window.setTimeout(() => {
      void backendRef.current.inspect().then(result => {
        if (result.status === 'unavailable') {
          setMessage(result.message)
          setPhase('unavailable')
        } else if (result.status === 'failed') {
          setMessage(result.message)
          setPhase('failed')
        } else {
          setInspection(result)
          setPhase('ready')
        }
      })
    }, VALIDATION_DELAY_MS)
  }

  const isBusy = phase === 'validating' || phase === 'importing'

  return (
    <dialog
      ref={dialogRef}
      data-testid="import-dialog"
      aria-labelledby="import-title"
      onClose={onClose}
      onCancel={onClose}
    >
      <div className="dialog-head">
        <div>
          <h2 className="dialog-title" id="import-title">
            导入课程包
          </h2>
          <p className="dialog-sub">先检查课程完整性，再确认课程需要的权限。</p>
        </div>
        <button type="button" className="icon-btn" aria-label="关闭导入" onClick={onClose}>
          <CloseIcon strokeWidth="1.8" />
        </button>
      </div>

      <div className="dialog-body">
        {phase === 'unavailable' ? (
          <div className="notice" role="status" data-testid="import-unavailable">
            <AlertIcon />
            <div>{message}</div>
          </div>
        ) : null}

        {phase === 'failed' ? (
          <div className="notice" role="alert" data-testid="import-failed">
            <AlertIcon />
            <div>{message}</div>
          </div>
        ) : null}

        {phase === 'ready' && inspection ? (
          <>
            <div className="file">
              <span className="file-icon" aria-hidden="true">
                <FileArchiveIcon />
              </span>
              <div style={{ minWidth: 0 }}>
                <div className="file-name" data-testid="import-file-name">
                  {inspection.courseTitle}
                </div>
                <div className="file-meta">已通过完整性检查</div>
              </div>
            </div>
            <div className="course-summary">
              <h3>{inspection.courseTitle}</h3>
              <p>{inspection.summary}</p>
            </div>
            <div className="permission" data-testid="permission-block">
              <h3>
                <AlertIcon />
                这门课程需要以下权限
              </h3>
              <ul>
                {inspection.permissions.map(permission => (
                  <li key={permission}>{permission}</li>
                ))}
              </ul>
              <p>只有你允许后，课程内容才会被读取；课程包本身不会自动运行任何东西。</p>
            </div>
          </>
        ) : null}

        {isBusy ? (
          <div className="status-line" role="status" data-testid="import-running">
            <span className="spinner" aria-hidden="true" />
            <span>{phase === 'validating' ? '正在校验课程包完整性…' : '正在导入课程内容…'}</span>
          </div>
        ) : null}
      </div>

      <div className="dialog-foot">
        <span className="spacer" />
        {phase === 'ready' ? (
          <>
            <button type="button" className="btn" data-testid="deny-import" onClick={handleDeny}>
              拒绝
            </button>
            <button
              type="button"
              className="btn btn-primary"
              data-testid="accept-import"
              onClick={() => void handleAllow()}
            >
              允许并导入
            </button>
          </>
        ) : null}
        {phase === 'failed' ? (
          <button type="button" className="btn" onClick={revalidate}>
            重试
          </button>
        ) : null}
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          关闭
        </button>
      </div>
    </dialog>
  )
}
