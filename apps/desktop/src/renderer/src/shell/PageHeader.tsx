import type { ReactNode } from 'react'

export interface PageHeaderProps {
  title: string
  subtitle: string
  actions?: ReactNode
}

/** 页面标题区（h1 + 说明 + 主操作），所有页面共用同一节奏。 */
export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <header className="topbar">
      <div className="page-head">
        <h1 className="page-title" data-testid="page-title">
          {title}
        </h1>
        <p className="page-sub">{subtitle}</p>
      </div>
      {actions ? <div className="actions">{actions}</div> : null}
    </header>
  )
}
