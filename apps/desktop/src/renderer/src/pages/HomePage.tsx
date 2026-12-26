import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useBootstrap } from '../hooks/useBootstrap'
import { useCourseOpening } from '../hooks/useCourseOpening'
import { useFeatureAvailability } from '../hooks/useFeatureAvailability'
import { useLearningRecordLookup } from '../hooks/useLearningRecordLookup'
import { APP_PATHS } from '../lib/app-paths'
import { resolveCoursePrimaryAction, resolveEffectiveRecent } from '../lib/course-primary-action'
import { useToast } from '../shell/Toast'
import { PageHeader } from '../shell/PageHeader'
import { CourseListItem } from '../components/CourseListItem'
import { EmptyLibrary, ImportDeniedNotice } from '../components/EmptyLibrary'
import { ImportDialog } from '../components/ImportDialog'
import { OpenCourseTransition } from '../components/OpenCourseTransition'
import { RecentAreaEmpty } from '../components/RecentAreaEmpty'
import { RecentLearningCard } from '../components/RecentLearningCard'
import { SparkleIcon, UploadIcon, PlusIcon } from '../components/icons'

const HOME_COURSE_LIMIT = 4

export function HomePage() {
  const { payload, reload } = useBootstrap()
  const { features } = useFeatureAvailability()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [isImportOpen, setImportOpen] = useState(false)
  const [isDeniedVisible, setDeniedVisible] = useState(false)

  const library = payload?.library ?? []
  const recent = resolveEffectiveRecent(payload?.recent ?? null, library)
  const hasLearningRecord = useLearningRecordLookup(recent)
  const recentEntry = recent ? (library.find(entry => entry.courseId === recent.courseId) ?? null) : null
  const { target, startOpening, cancelOpening, completeOpening } = useCourseOpening(library)

  const openImport = () => setImportOpen(true)

  const handleImported = (title: string) => {
    showToast(`已导入《${title}》`)
    void reload()
  }

  const headerActions = (
    <>
      <button type="button" className="btn" data-testid="page-action" data-entry="import" onClick={openImport}>
        <UploadIcon />
        导入课程包
      </button>
      <button
        type="button"
        className="btn btn-primary"
        data-testid="page-action"
        data-entry="create"
        onClick={() => navigate(APP_PATHS.author + '/new')}
      >
        <PlusIcon />
        新建课程
      </button>
      <span className="ai-wrap">
        <button
          type="button"
          className="btn"
          data-testid="page-action"
          data-entry="ai"
          disabled={!features.ai}
          aria-describedby={features.ai ? undefined : 'ai-note'}
        >
          <SparkleIcon />
          用 AI 生成课程
        </button>
        {features.ai ? null : (
          <span className="ai-hint" id="ai-note">
            未配置 AI 服务
          </span>
        )}
      </span>
    </>
  )

  return (
    <>
      <PageHeader
        title="你的本地工作台"
        subtitle="课程、任务与进度都保存在这台电脑上。"
        actions={headerActions}
      />
      <div className="content">
        <section className="view" data-testid="home-page" aria-labelledby="page-title">
          {isDeniedVisible ? (
            <ImportDeniedNotice
              onRetry={() => {
                setDeniedVisible(false)
                openImport()
              }}
            />
          ) : null}

          {library.length === 0 ? (
            <EmptyLibrary
              aiEnabled={features.ai}
              onImport={openImport}
              onCreate={() => navigate(APP_PATHS.author + '/new')}
            />
          ) : (
            <>
              {recent && recentEntry ? (
                <RecentLearningCard
                  recent={recent}
                  entry={recentEntry}
                  onContinue={() => startOpening(recent.courseId, recent.taskId)}
                />
              ) : (
                <RecentAreaEmpty />
              )}

              <section id="courses" aria-labelledby="courses-title">
                <div className="section-head">
                  <h2 className="section-title" id="courses-title">
                    我的课程
                  </h2>
                  <button
                    type="button"
                    className="link-btn"
                    data-testid="view-all-courses"
                    onClick={() => navigate(APP_PATHS.library)}
                  >
                    查看全部课程
                  </button>
                </div>
                <div className="grid">
                  {library.slice(0, HOME_COURSE_LIMIT).map(entry => {
                    const action = resolveCoursePrimaryAction(entry.courseId, recent, hasLearningRecord)
                    return (
                      <CourseListItem
                        key={entry.courseId}
                        entry={entry}
                        action={action}
                        onOpen={() =>
                          startOpening(entry.courseId, action.kind === 'continue' ? recent?.taskId ?? null : null)
                        }
                      />
                    )
                  })}
                </div>
                {library.length > HOME_COURSE_LIMIT ? (
                  <p className="course-note" style={{ marginTop: 12 }}>
                    还有 {library.length - HOME_COURSE_LIMIT} 门课程，在课程库中查看。
                  </p>
                ) : null}
              </section>
            </>
          )}
        </section>
      </div>

      <ImportDialog
        open={isImportOpen}
        onClose={() => setImportOpen(false)}
        onDenied={() => {
          setImportOpen(false)
          setDeniedVisible(true)
        }}
        onImported={handleImported}
      />
      <OpenCourseTransition target={target} onCancel={cancelOpening} onReady={completeOpening} />
    </>
  )
}
