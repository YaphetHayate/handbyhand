import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useBootstrap } from '../../hooks/useBootstrap'
import { APP_PATHS } from '../../lib/app-paths'
import { PagePlaceholder } from '../../components/PagePlaceholder'

/**
 * 学习页占位（#4 接管正文）。
 * #1 只校验课程在库并展示位置；位置只来自 URL 的 task 参数（由入口构造器传入）。
 */
export function StudyPage() {
  const { courseId = '' } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { payload } = useBootstrap()

  const taskId = searchParams.get('task')
  const entry = payload?.library.find(course => course.courseId === courseId) ?? null

  if (!entry) {
    return (
      <PagePlaceholder
        testId="study-not-found"
        heading="课程没有找到"
        subtitle="这门课程可能已被移除。"
        note="回到课程库重新选择一门课程。"
        backLabel="返回首页"
        onBack={() => navigate(APP_PATHS.home)}
      />
    )
  }

  return (
    <div
      className="placeholder"
      data-testid="study-page"
      data-course-id={entry.courseId}
      data-task-id={taskId ?? ''}
      data-course-name={entry.title}
    >
      <div className="topbar">
        <div className="page-head">
          <h1 className="page-title" data-testid="page-title">
            {entry.title}
          </h1>
          <p className="page-sub">学习页占位：章节阅读与任务位置由学习工作台（#4）接入。</p>
        </div>
      </div>
      <div className="content">
        <section className="empty">
          <h2>课程已就绪</h2>
          <p>课程已经入库，可以在学习工作台中阅读与练习；当前版本只提供入口与位置占位。</p>
          {taskId ? (
            <p className="about-line" data-testid="study-task-id">
              上次位置：{taskId}
            </p>
          ) : (
            <p className="about-line" data-testid="study-task-id-empty">
              这门课程还没有保存的学习位置。
            </p>
          )}
          <div className="actions" style={{ marginTop: 20 }}>
            <button type="button" className="btn" onClick={() => navigate(APP_PATHS.home)}>
              返回首页
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}
