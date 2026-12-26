import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { LibraryEntry } from '../../../shared/schemas'
import { useToast } from '../shell/Toast'
import { studyPath } from '../lib/app-paths'
import type { OpenCourseTarget } from '../components/OpenCourseTransition'

export interface CourseOpening {
  target: OpenCourseTarget | null
  startOpening: (courseId: string, taskId: string | null) => void
  cancelOpening: () => void
  completeOpening: (completed: OpenCourseTarget) => void
}

/** 打开课程的过渡控制：课程缺失时留在原页并提示，不跳转到其他课程。 */
export function useCourseOpening(library: LibraryEntry[]): CourseOpening {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [target, setTarget] = useState<OpenCourseTarget | null>(null)

  const startOpening = useCallback(
    (courseId: string, taskId: string | null) => {
      const entry = library.find(course => course.courseId === courseId)
      if (!entry) {
        showToast('这门课程不在课程库中，可能已被移除')
        return
      }
      setTarget({ courseId, taskId, title: entry.title })
    },
    [library, showToast],
  )

  const cancelOpening = useCallback(() => setTarget(null), [])

  const completeOpening = useCallback(
    (completed: OpenCourseTarget) => {
      setTarget(null)
      navigate(studyPath(completed.courseId, completed.taskId))
    },
    [navigate],
  )

  return { target, startOpening, cancelOpening, completeOpening }
}
