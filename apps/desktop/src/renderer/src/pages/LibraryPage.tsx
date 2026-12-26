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
import { EmptyLibrary } from '../components/EmptyLibrary'
import { ImportDialog } from '../components/ImportDialog'
import { OpenCourseTransition } from '../components/OpenCourseTransition'
import { SearchIcon, UploadIcon, PlusIcon } from '../components/icons'

export function LibraryPage() {
  const { payload, reload } = useBootstrap()
  const { features } = useFeatureAvailability()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [isImportOpen, setImportOpen] = useState(false)

  const library = payload?.library ?? []
  const recent = resolveEffectiveRecent(payload?.recent ?? null, library)
  const hasLearningRecord = useLearningRecordLookup(recent)
  const { target, startOpening, cancelOpening, completeOpening } = useCourseOpening(library)

  const normalizedQuery = query.trim().toLocaleLowerCase()
  const filteredLibrary = normalizedQuery
    ? library.filter(entry => entry.title.toLocaleLowerCase().includes(normalizedQuery))
    : library

  const headerActions = (
    <>
      <button
        type="button"
        className="btn"
        data-testid="page-action"
        data-entry="import"
        onClick={() => setImportOpen(true)}
      >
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
    </>
  )

  return (
    <>
      <PageHeader
        title="课程库"
        subtitle="按名称找到自己的课程，从这里开始或继续学习。"
        actions={headerActions}
      />
      <div className="content">
        <section className="view" data-testid="library-page" aria-labelledby="page-title">
          {library.length === 0 ? (
            <EmptyLibrary
              aiEnabled={features.ai}
              onImport={() => setImportOpen(true)}
              onCreate={() => navigate(APP_PATHS.author + '/new')}
            />
          ) : (
            <>
              <div className="toolbar">
                <label className="search">
                  <SearchIcon strokeWidth="1.8" />
                  <input
                    type="search"
                    data-testid="course-search"
                    placeholder="按名称查找课程"
                    aria-label="按名称查找课程"
                    autoComplete="off"
                    value={query}
                    onChange={event => setQuery(event.target.value)}
                  />
                </label>
              </div>
              <div className="grid list-grid">
                {filteredLibrary.map(entry => {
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
              {filteredLibrary.length === 0 ? (
                <p className="list-empty" data-testid="list-empty" role="status">
                  没有找到符合条件的课程。换一个名称再试试。
                </p>
              ) : null}
            </>
          )}
        </section>
      </div>

      <ImportDialog
        open={isImportOpen}
        onClose={() => setImportOpen(false)}
        onDenied={() => setImportOpen(false)}
        onImported={title => {
          showToast(`已导入《${title}》`)
          void reload()
        }}
      />
      <OpenCourseTransition target={target} onCancel={cancelOpening} onReady={completeOpening} />
    </>
  )
}
