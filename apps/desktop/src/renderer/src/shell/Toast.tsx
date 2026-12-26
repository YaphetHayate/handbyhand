import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

const TOAST_DURATION_MS = 2600

interface ToastControls {
  showToast: (message: string) => void
}

const ToastContext = createContext<ToastControls | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null)
  const timerRef = useRef<number | null>(null)

  const showToast = useCallback((nextMessage: string) => {
    setMessage(nextMessage)
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => {
      setMessage(null)
      timerRef.current = null
    }, TOAST_DURATION_MS)
  }, [])

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  const controls = useMemo<ToastControls>(() => ({ showToast }), [showToast])

  return (
    <ToastContext.Provider value={controls}>
      {children}
      <div
        className="toast"
        data-testid="toast"
        data-show={message ? 'true' : 'false'}
        role="status"
        aria-live="polite"
      >
        {message ?? ''}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastControls {
  const controls = useContext(ToastContext)
  if (!controls) throw new Error('useToast 必须在 ToastProvider 内使用')
  return controls
}
