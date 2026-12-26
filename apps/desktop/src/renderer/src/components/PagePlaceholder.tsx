export interface PagePlaceholderProps {
  testId: string
  heading: string
  subtitle: string
  note: string
  backLabel?: string
  onBack?: () => void
}

/** 可辨识的占位页：标题 + 说明 + 返回，避免让用户以为功能已完成。 */
export function PagePlaceholder({
  testId,
  heading,
  subtitle,
  note,
  backLabel,
  onBack,
}: PagePlaceholderProps) {
  return (
    <div className="placeholder" data-testid={testId}>
      <div className="topbar">
        <div className="page-head">
          <h1 className="page-title" data-testid="page-title">
            {heading}
          </h1>
          <p className="page-sub">{subtitle}</p>
        </div>
      </div>
      <div className="content">
        <section className="empty">
          <h2>{heading}</h2>
          <p>{note}</p>
          {backLabel && onBack ? (
            <div className="actions" style={{ marginTop: 20 }}>
              <button type="button" className="btn" onClick={onBack}>
                {backLabel}
              </button>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  )
}
