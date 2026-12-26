import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import type { AppInfo, BootstrapPayload } from '../../../shared/api'
import type { LibraryEntry, RecentLearning } from '../../../shared/schemas'
import { HomePage } from './HomePage'
import { BootstrapProvider } from '../hooks/useBootstrap'
import { FeatureAvailabilityProvider } from '../hooks/useFeatureAvailability'
import { ToastProvider } from '../shell/Toast'

const appInfo: AppInfo = {
  version: '1.0.0',
  dataDir: 'C:\\Users\\tester\\AppData\\Roaming\\HandByHand\\data',
  userDataDir: 'C:\\Users\\tester\\AppData\\Roaming\\HandByHand',
  platform: 'win32',
}

afterEach(() => {
  cleanup()
})

function entry(courseId: string, title: string): LibraryEntry {
  return {
    courseId,
    title,
    summary: '',
    chapterCount: 8,
    packageVersion: 1,
    contentDir: courseId,
    importedAt: '2026-12-26T10:00:00.000Z',
  }
}

function payloadWith(
  library: LibraryEntry[],
  recent: RecentLearning | null,
): BootstrapPayload {
  return { status: 'ready', appInfo, library, recent, error: null }
}

function renderHome(payload: BootstrapPayload) {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <FeatureAvailabilityProvider>
        <BootstrapProvider load={async () => payload}>
          <ToastProvider>
            <HomePage />
          </ToastProvider>
        </BootstrapProvider>
      </FeatureAvailabilityProvider>
    </MemoryRouter>,
  )
}

describe('首页（D12 判定表）', () => {
  it('空库显示导入与创建入口，AI 入口禁用且说明原因，不渲染最近学习', async () => {
    renderHome(payloadWith([], null))
    await screen.findByTestId('home-page')

    const entries = screen.getAllByTestId('empty-entry')
    expect(entries.map(node => node.dataset.entry)).toEqual(['import', 'create', 'ai'])
    expect(entries[0].dataset.enabled).toBe('true')
    expect(entries[1].dataset.enabled).toBe('true')
    expect(entries[2].dataset.enabled).toBe('false')
    expect(screen.getByText('未配置 AI 服务')).toBeTruthy()
    expect(screen.queryByTestId('recent-section')).toBeNull()
    expect(screen.queryByTestId('recent-card')).toBeNull()
  })

  it('有课程但无学习记录时不渲染最近学习，课程卡全部「开始学习」', async () => {
    renderHome(payloadWith([entry('a', '课程 A'), entry('b', '课程 B')], null))
    await screen.findByTestId('home-page')

    expect(screen.queryByTestId('recent-section')).toBeNull()
    const actions = screen.getAllByTestId('course-primary-action')
    expect(actions.map(node => node.textContent)).toEqual(['开始学习', '开始学习'])
    expect(actions.map(node => node.dataset.path)).toEqual(['/study/a', '/study/b'])
  })

  it('有真实学习记录时渲染最近学习卡，记录课程为「继续学习」且指向对应任务', async () => {
    const recent: RecentLearning = {
      courseId: 'b',
      taskId: 'T3',
      taskTitle: '配置模型',
      studiedAt: '2026-12-26T12:05:00.000Z',
    }
    renderHome(payloadWith([entry('a', '课程 A'), entry('b', '课程 B')], recent))
    await screen.findByTestId('home-page')

    const card = screen.getByTestId('recent-card')
    expect(card.dataset.courseId).toBe('b')
    expect(card.dataset.taskId).toBe('T3')
    expect(screen.getByTestId('recent-position').textContent).toContain('配置模型')

    const actions = screen.getAllByTestId('course-primary-action')
    expect(actions[0].textContent).toBe('开始学习')
    expect(actions[1].textContent).toBe('继续学习')
    expect(actions[1].dataset.path).toBe('/study/b?task=T3')
  })

  it('点击课程卡主操作进入打开过渡层', async () => {
    renderHome(payloadWith([entry('a', '课程 A')], null))
    await screen.findByTestId('home-page')

    fireEvent.click(screen.getByTestId('course-primary-action'))
    const overlay = await screen.findByTestId('opening-overlay')
    expect(overlay).toBeTruthy()
  })

  it('记录指向已移除课程时最近学习不出现，也不以其他课程回退', async () => {
    const recent: RecentLearning = {
      courseId: 'removed',
      taskId: 'T9',
      taskTitle: '已移除任务',
      studiedAt: '2026-12-26T12:05:00.000Z',
    }
    renderHome(payloadWith([entry('a', '课程 A')], recent))
    await screen.findByTestId('home-page')

    expect(screen.queryByTestId('recent-section')).toBeNull()
    expect(screen.getByTestId('course-primary-action').textContent).toBe('开始学习')
  })
})
