import { useBootstrap } from '../hooks/useBootstrap'
import { getDesktop } from '../lib/desktop'
import { useToast } from '../shell/Toast'
import { PageHeader } from '../shell/PageHeader'

export function SettingsPage() {
  const { payload } = useBootstrap()
  const { showToast } = useToast()
  const appInfo = payload?.appInfo
  const courseCount = payload?.library.length ?? 0

  const handleOpenDataDir = async () => {
    try {
      await getDesktop().app.openDataDir()
      showToast('已打开本地数据文件夹')
    } catch (error) {
      showToast(error instanceof Error ? error.message : '无法打开本地数据文件夹')
    }
  }

  return (
    <>
      <PageHeader title="设置" subtitle="本地数据、学习记录和外观。" />
      <div className="content">
        <section className="settings" data-testid="settings-page">
          <section className="card" aria-labelledby="set-local">
            <h2 id="set-local">本地数据</h2>
            <div className="row">
              <div>
                <div className="row-label">课程与学习记录</div>
                <div className="row-desc">保存在这台电脑的应用数据目录，不需要登录。</div>
              </div>
              <span className="badge ok">仅本机</span>
            </div>
            <div className="row">
              <div style={{ minWidth: 0 }}>
                <div className="row-label">存储位置</div>
                <div className="path" data-testid="data-dir">
                  {appInfo?.dataDir ?? '（等待本地存储就绪）'}
                </div>
              </div>
              <button
                type="button"
                className="btn"
                data-testid="open-data-dir"
                onClick={() => void handleOpenDataDir()}
              >
                打开所在文件夹
              </button>
            </div>
            <div className="row">
              <div>
                <div className="row-label">课程数量</div>
                <div className="row-desc">当前有 {courseCount} 门课程保存在本机。</div>
              </div>
            </div>
          </section>

          <section className="card" aria-labelledby="set-about">
            <h2 id="set-about">关于</h2>
            <div className="row">
              <div>
                <div className="row-label">手把手 {appInfo?.version ?? '—'}</div>
                <div className="row-desc">Windows 本地学习与课程创作。</div>
              </div>
              <span className="badge">本地优先</span>
            </div>
            <p className="about-line" style={{ marginTop: 10 }}>
              课程、进度与实践成果都留在本机，分享课程包时需要你手动导出。应用不要求注册或登录。
            </p>
          </section>
        </section>
      </div>
    </>
  )
}
