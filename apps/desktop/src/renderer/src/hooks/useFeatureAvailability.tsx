import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export interface FeatureAvailability {
  /** R26：AI 不可用只影响依赖它的入口（首页「AI 生成课程」），其余入口照常可达。 */
  features: { ai: boolean }
  setFeature: (name: keyof FeatureAvailability['features'], available: boolean) => void
}

const FeatureContext = createContext<FeatureAvailability | null>(null)

export function FeatureAvailabilityProvider({ children }: { children: ReactNode }) {
  const [features, setFeatures] = useState<FeatureAvailability['features']>({ ai: false })

  const setFeature = useCallback(
    (name: keyof FeatureAvailability['features'], available: boolean) => {
      setFeatures(previous => (previous[name] === available ? previous : { ...previous, [name]: available }))
    },
    [],
  )

  const value = useMemo<FeatureAvailability>(() => ({ features, setFeature }), [features, setFeature])

  return <FeatureContext.Provider value={value}>{children}</FeatureContext.Provider>
}

export function useFeatureAvailability(): FeatureAvailability {
  const value = useContext(FeatureContext)
  if (!value) throw new Error('useFeatureAvailability 必须在 FeatureAvailabilityProvider 内使用')
  return value
}
