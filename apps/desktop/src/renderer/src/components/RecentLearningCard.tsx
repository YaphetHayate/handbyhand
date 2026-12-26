import type { LibraryEntry, RecentLearning } from '../../../shared/schemas'
import { formatStudiedAt } from '../lib/format'
import { CubeIcon } from './icons'

export interface RecentLearningCardProps {
  recent: RecentLearning
  entry: LibraryEntry
  onContinue: () => void
}

/**
 * 最近学习卡：仅在存在真实正式学习记录时渲染（D12）。
 * 展示的课程与任务来自记录本身，不附加任何进度百分比或虚构章节。
 */
export function RecentLearningCard({ recent, entry, onContinue }: RecentLearningCardProps) {
  return (
    <section id="recent" aria-labelledby="recent-title" data-testid="recent-section">
      <div className="section-head">
        <h2 className="section-title" id="recent-title">
          最近学习
        </h2>
        <span className="section-meta" data-testid="recent-time">
          {formatStudiedAt(recent.studiedAt)}
        </span>
      </div>
      <div
        className="recent-card"
        data-testid="recent-card"
        data-course-id={recent.courseId}
        data-task-id={recent.taskId ?? ''}
      >
        <div className="cover" aria-hidden="true">
          <CubeIcon stroke="#fff" strokeWidth="1.1" />
          <span className="cover-tag">{entry.title}</span>
        </div>
        <div className="recent-body">
          <div>
            <h3 className="recent-title">{entry.title}</h3>
            <div className="recent-meta">
              <span>{entry.chapterCount} 章</span>
              <span className="recent-position" data-testid="recent-position">
                上次学到「{recent.taskTitle}」
              </span>
            </div>
          </div>
          <div className="recent-actions">
            <button
              type="button"
              className="btn btn-primary"
              data-testid="continue-learning"
              onClick={onContinue}
            >
              继续学习
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
