import type { LibraryEntry } from '../../../shared/schemas'
import type { CoursePrimaryAction } from '../lib/course-primary-action'
import { formatCourseScale } from '../lib/format'
import { CubeIcon } from './icons'

export interface CourseListItemProps {
  entry: LibraryEntry
  action: CoursePrimaryAction
  onOpen: () => void
}

/** 课程卡：主操作文案与路径全部来自 resolveCoursePrimaryAction，卡片自身不做判定。 */
export function CourseListItem({ entry, action, onOpen }: CourseListItemProps) {
  const badgeLabel = action.kind === 'continue' ? '学习中' : '尚未开始'
  return (
    <article
      className="course"
      data-testid="course-item"
      data-course-id={entry.courseId}
      data-course-name={entry.title}
    >
      <div className="course-cover" aria-hidden="true">
        <CubeIcon />
      </div>
      <div className="course-main">
        <h3 className="course-title">{entry.title}</h3>
        <div className="course-meta">
          <span>{formatCourseScale(entry)}</span>
          <span className="badge">{badgeLabel}</span>
        </div>
        <div className="course-foot">
          <span className="course-note">{entry.summary || '课程内容保存在本机'}</span>
          <button
            type="button"
            className="btn btn-ghost course-action"
            data-testid="course-primary-action"
            data-action={action.kind}
            data-path={action.path}
            onClick={onOpen}
          >
            {action.label}
          </button>
        </div>
      </div>
    </article>
  )
}
