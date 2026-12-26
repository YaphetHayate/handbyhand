import { RouterProvider } from 'react-router-dom'
import { BootstrapProvider, useBootstrap } from './hooks/useBootstrap'
import { FeatureAvailabilityProvider } from './hooks/useFeatureAvailability'
import { ErrorView } from './components/ErrorView'
import { router } from './routes'

function SplashScreen() {
  return (
    <div className="splash" data-testid="splash" role="status" aria-live="polite">
      正在准备本地工作台…
    </div>
  )
}

function BootstrapGate() {
  const { status, payload, error } = useBootstrap()

  if (status === 'loading') return <SplashScreen />

  if (status === 'error' || !payload) {
    return (
      <ErrorView
        code={error?.code ?? 'UNKNOWN_ERROR'}
        message={error?.message ?? '无法读取本地数据'}
      />
    )
  }

  if (payload.status === 'error') {
    return (
      <ErrorView
        code={payload.error?.code ?? 'STORAGE_ERROR'}
        message={payload.error?.message ?? '本地数据库不可用'}
        dataDir={payload.appInfo.dataDir}
      />
    )
  }

  return <RouterProvider router={router} />
}

export function App() {
  return (
    <FeatureAvailabilityProvider>
      <BootstrapProvider>
        <BootstrapGate />
      </BootstrapProvider>
    </FeatureAvailabilityProvider>
  )
}
