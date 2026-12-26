import { useNavigate, useParams } from 'react-router-dom'
import { APP_PATHS } from '../../lib/app-paths'
import { PagePlaceholder } from '../../components/PagePlaceholder'

/** 创作页占位（#8 接管草稿与编辑）：新建与已存草稿都指向这里。 */
export function AuthorPage() {
  const { draftId } = useParams()
  const navigate = useNavigate()
  const isNewDraft = draftId === undefined

  return (
    <PagePlaceholder
      testId="author-page"
      heading={isNewDraft ? '新建课程' : '编辑草稿'}
      subtitle="课程创作工作台由课程模块提供，当前版本只提供入口。"
      note={
        isNewDraft
          ? '创建课程后会先保存为草稿，草稿不会出现在最近学习里；完整的章节与任务编辑由创作工作台接入。'
          : '草稿内容与编辑操作由创作工作台接入；草稿不计入最近学习记录。'
      }
      backLabel="返回首页"
      onBack={() => navigate(APP_PATHS.home)}
    />
  )
}
