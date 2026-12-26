import { DocumentIcon, SparkleIcon, UploadIcon } from './icons'

export interface EmptyLibraryProps {
  aiEnabled: boolean
  onImport: () => void
  onCreate: () => void
}

/** 空课程库：同时给出导入与创建入口；AI 入口仅在未配置时禁用并写明原因（R26）。 */
export function EmptyLibrary({ aiEnabled, onImport, onCreate }: EmptyLibraryProps) {
  return (
    <div className="empty" data-testid="empty-library">
      <h2>从一门课开始</h2>
      <p>导入作者分享的课程包，或自己动手创建一门课。课程、练习和进度都保存在本机，不需要注册。</p>
      <div className="ways">
        <button
          type="button"
          className="way"
          data-testid="empty-entry"
          data-entry="import"
          data-label="导入课程包"
          data-enabled="true"
          onClick={onImport}
        >
          <span className="way-icon" aria-hidden="true">
            <UploadIcon />
          </span>
          <span className="way-title">导入课程包</span>
          <span className="way-desc">接收 .hbcourse 课程包。导入前会检查完整性，并先询问课程需要的权限。</span>
        </button>
        <button
          type="button"
          className="way"
          data-testid="empty-entry"
          data-entry="create"
          data-label="手动创建"
          data-enabled="true"
          onClick={onCreate}
        >
          <span className="way-icon" aria-hidden="true">
            <DocumentIcon />
          </span>
          <span className="way-title">手动创建</span>
          <span className="way-desc">从章节、任务和通关条件开始写。写完可以先试学，再分享给其他人。</span>
        </button>
        <div
          className="way"
          data-testid="empty-entry"
          data-entry="ai"
          data-label="AI 生成课程"
          data-enabled={aiEnabled ? 'true' : 'false'}
          aria-disabled={aiEnabled ? undefined : 'true'}
        >
          <span className="way-icon" aria-hidden="true">
            <SparkleIcon />
          </span>
          <span className="way-title">AI 生成课程</span>
          <span className="way-desc">说出想学什么，由 AI 先给大纲再生成课程。</span>
          {aiEnabled ? null : <span className="way-note">需要先在设置中配置 AI 服务</span>}
        </div>
      </div>
    </div>
  )
}

export interface ImportDeniedNoticeProps {
  onRetry: () => void
}

/** 拒绝授权后的首页内联提示：写明「未读取、未执行」，可重新发起导入。 */
export function ImportDeniedNotice({ onRetry }: ImportDeniedNoticeProps) {
  return (
    <div className="notice" id="denied" role="alert" data-testid="import-denied">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v5M12 16.5h.01" />
      </svg>
      <div>
        <strong>导入已取消。</strong>
        你拒绝了这门课程的权限请求，课程内容没有被读取，也没有执行任何操作。
        <button type="button" className="link-btn" data-testid="retry-import" onClick={onRetry}>
          重新导入
        </button>
      </div>
    </div>
  )
}
