import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { BootstrapPayload } from '../../../shared/api'
import { getDesktop } from '../lib/desktop'

export type BootstrapPhase = 'loading' | 'ready' | 'error'

export interface BootstrapSnapshot {
  status: BootstrapPhase
  payload: BootstrapPayload | null
  error: { code: string; message: string } | null
  reload: () => Promise<void>
}

const BootstrapContext = createContext<BootstrapSnapshot | null>(null)

export interface BootstrapProviderProps {
  children: ReactNode
  /** 测试注入点：默认真实调用 window.desktop.app.bootstrap()。 */
  load?: () => Promise<BootstrapPayload>
}

function errorCodeOf(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    return String((error as { code: unknown }).code)
  }
  return 'UNKNOWN_ERROR'
}

function errorMessageOf(error: unknown): string {
  if (error instanceof Error) return error.message
  return '无法读取本地数据'
}

export function BootstrapProvider({ children, load }: BootstrapProviderProps) {
  const [snapshot, setSnapshot] = useState<Omit<BootstrapSnapshot, 'reload'>>({
    status: 'loading',
    payload: null,
    error: null,
  })

  const loadPayload = useCallback(async () => {
    const loader = load ?? (() => getDesktop().app.bootstrap())
    try {
      const payload = await loader()
      setSnapshot({
        status: payload.status === 'ready' ? 'ready' : 'error',
        payload,
        error: payload.error,
      })
    } catch (error) {
      setSnapshot({
        status: 'error',
        payload: null,
        error: { code: errorCodeOf(error), message: errorMessageOf(error) },
      })
    }
  }, [load])

  useEffect(() => {
    void loadPayload()
  }, [loadPayload])

  const reload = useCallback(async () => {
    await loadPayload()
  }, [loadPayload])

  const value = useMemo<BootstrapSnapshot>(
    () => ({ ...snapshot, reload }),
    [snapshot, reload],
  )

  return <BootstrapContext.Provider value={value}>{children}</BootstrapContext.Provider>
}

export function useBootstrap(): BootstrapSnapshot {
  const value = useContext(BootstrapContext)
  if (!value) throw new Error('useBootstrap 必须在 BootstrapProvider 内使用')
  return value
}
