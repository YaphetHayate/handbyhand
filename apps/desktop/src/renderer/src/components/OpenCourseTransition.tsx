import { useEffect, useRef, useState } from 'react'

export interface OpenCourseTarget {
  courseId: string
  taskId: string | null
  title: string
}

export interface OpenCourseTransitionProps {
  target: OpenCourseTarget | null
  onCancel: () => void
  onReady: (target: OpenCourseTarget) => void
}

const STEP_ONE_DONE_MS = 160
const STEP_TWO_DONE_MS = 320
const READY_MS = 460

/**
 * 打开课程的过渡层：读取课程结构 → 恢复上次位置。
 * S1 由 #1 立即完成步骤后交给学习页；#4 接入真实加载时替换计时来源，壳与文案不动。
 */
export function OpenCourseTransition({ target, onCancel, onReady }: OpenCourseTransitionProps) {
  const [completedSteps, setCompletedSteps] = useState(0)
  const onReadyRef = useRef(onReady)
  onReadyRef.current = onReady

  useEffect(() => {
    if (!target) {
      setCompletedSteps(0)
      return
    }
    setCompletedSteps(0)
    const timerOne = window.setTimeout(() => setCompletedSteps(1), STEP_ONE_DONE_MS)
    const timerTwo = window.setTimeout(() => setCompletedSteps(2), STEP_TWO_DONE_MS)
    const timerReady = window.setTimeout(() => onReadyRef.current(target), READY_MS)
    return () => {
      window.clearTimeout(timerOne)
      window.clearTimeout(timerTwo)
      window.clearTimeout(timerReady)
    }
  }, [target])

  if (!target) return null

  return (
    <div
      className="opening"
      data-testid="opening-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="opening-title"
    >
      <div className="opening-panel">
        <div>
          <div className="opening-kicker">本地学习</div>
          <h2 className="opening-title" id="opening-title">
            正在打开《{target.title}》
          </h2>
        </div>
        <div className="opening-steps" aria-live="polite">
          <div className="opening-step" data-done={completedSteps >= 1 ? 'true' : 'false'}>
            <span className="tick" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                <path d="m5 12.5 4.5 4.5L19 7" />
              </svg>
            </span>
            读取课程结构
          </div>
          <div className="opening-step" data-done={completedSteps >= 2 ? 'true' : 'false'}>
            <span className="tick" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                <path d="m5 12.5 4.5 4.5L19 7" />
              </svg>
            </span>
            恢复上次学习位置
          </div>
        </div>
        <p className="about-line">课程内容只在这台电脑上读取。</p>
        <div className="opening-actions">
          <button type="button" className="btn" data-testid="opening-cancel" onClick={onCancel}>
            取消
          </button>
        </div>
      </div>
    </div>
  )
}
