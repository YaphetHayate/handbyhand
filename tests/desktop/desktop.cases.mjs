/**
 * 桌面工作台（#1）测试先行用例 —— 对应 requirements/desktop.md
 *
 * 执行入口：node tests/desktop/desktop.cases.mjs <selector>
 * 每条用例一个选择器，退出码 0 且末行打印 `RDD_PASS <selector>` 视为通过。
 *
 * 断言只锚定需求可观测的行为面（入口可达、课程按名称定位、最近学习指向、重启后可用），
 * 不预设实现形态。实现未交付时由适配层 skip，见 ./adapter.mjs 的接缝说明。
 *
 * 关联验收标准（acceptance 字段与用例库一致）：
 *   AC-1.1 未登录、未配置 AI 的新安装可到达首页/课程库/设置；空课程库给出导入与创建入口
 *   AC-1.2 课程入库后可按名称找到并打开；两门课程分别学习后最近学习指向最近实际学习的一门
 *   AC-1.3 关闭重开后本机课程与已保存记录仍可用；继续学习返回对应任务
 */

import assert from 'node:assert/strict'
import { loadDriver } from './adapter.mjs'

const selector = process.argv[2]

/** 启动一份全新本机 profile，用例结束（无论成败）都关闭会话 */
async function withApp(driver, options, body) {
  const app = await driver.launch(options)
  try {
    return await body(app)
  } finally {
    await app.close()
  }
}

async function seedTwo(app) {
  const first = await app.seedCourse({ name: '基础课程 A' })
  const second = await app.seedCourse({ name: '进阶课程 B' })
  return { first, second }
}

const CASES = {
  // ---------- AC-1.1 新安装可到达三处、空状态给出入口 ----------

  'TC-001': {
    title: '全新安装无账号启动直接进入首页',
    async run(driver) {
      await withApp(driver, { ai: 'unset' }, async app => {
        const prompts = await app.loginPrompts()
        assert.deepEqual(prompts, [], '无账号新安装启动后不应出现登录或注册界面（R18）')

        const home = await app.open('home')
        assert.equal(home.screen, 'home', '启动后应直接进入首页')
        assert.ok(home.title?.trim(), '首页应有可辨识标题')
      })
    },
  },

  'TC-003': {
    title: '空课程库同时给出导入与创建入口',
    async run(driver) {
      await withApp(driver, { ai: 'unset' }, async app => {
        const state = await app.libraryState()
        assert.ok(Array.isArray(state.courses), '课程库应返回课程列表')
        assert.equal(state.courses.length, 0, '新安装课程库应为空')

        const missing = ['import', 'create'].filter(key => !state.emptyHints?.[key]?.label?.trim())
        assert.deepEqual(missing, [], '空课程库应同时给出导入与创建入口（AC-1.1）')
        for (const key of ['import', 'create']) {
          assert.notEqual(state.emptyHints[key].enabled, false, `空状态的「${key}」入口不应被禁用`)
        }
      })
    },
  },

  'TC-004': {
    title: '无记录时首页不虚构课程与进度',
    async run(driver) {
      await withApp(driver, { ai: 'unset' }, async app => {
        const state = await app.libraryState()
        assert.deepEqual(state.courses, [], '无记录时课程库应为空')

        const recent = await app.recentLearning()
        assert.equal(recent, null, '无学习记录时最近学习应为空，不得虚构（AC-1.1 边界）')

        const home = await app.open('home')
        const fabricated = (home.entries ?? []).filter(entry =>
          entry.kind === 'recent-learning' || entry.kind === 'progress')
        assert.deepEqual(fabricated, [], '首页不得展示不存在的最近学习或进度条目')
      })
    },
  },

  'TC-002': {
    title: '首页课程库设置三处可辨识且返回行为一致',
    async run(driver) {
      await withApp(driver, { ai: 'unset' }, async app => {
        const home = await app.open('home')
        const navEntries = home.entries.filter(entry => entry.kind === 'navigation')
        assert.deepEqual(
          navEntries.map(entry => entry.label),
          ['首页', '课程库', '设置'],
          '导航三处入口文案应可辨识',
        )

        for (const [screen, path] of [['library', '/library'], ['settings', '/settings'], ['home', '/']]) {
          const view = await app.open(screen)
          assert.equal(view.screen, screen, `应可到达 ${screen}`)
          assert.equal(await app.currentNav(), path, `停留在 ${screen} 时应对应高亮 ${path}`)
        }

        assert.deepEqual(await app.loginPrompts(), [], '三处进出与返回后不应出现登录拦截')
      })
    },
  },

  'TC-005': {
    title: '未配置 AI 服务时三处仍可达且不阻塞无关入口',
    async run(driver) {
      await withApp(driver, { ai: 'unset' }, async app => {
        const ai = await app.aiState()
        assert.equal(ai.configured, false, '前置：AI 服务未配置')
        assert.notEqual(ai.entryBlocked, true, 'AI 未配置不得阻塞首页/课程库/设置（R26）')

        const reached = []
        for (const screen of ['home', 'library', 'settings']) {
          const view = await app.open(screen)
          assert.equal(view.screen, screen, `应可到达 ${screen}`)
          reached.push(view.screen)
        }
        assert.deepEqual(reached, ['home', 'library', 'settings'])
      })
    },
  },

  'TC-006': {
    title: '断网状态下启动与三处导航不受影响',
    async run(driver) {
      await withApp(driver, { ai: 'unset', network: 'offline' }, async app => {
        for (const screen of ['home', 'library', 'settings']) {
          const view = await app.open(screen)
          assert.equal(view.screen, screen, `断网时仍应可到达 ${screen}（R17 本地优先）`)
        }
        const state = await app.libraryState()
        assert.deepEqual(state.courses, [], '断网时空课程库应正常返回空列表而不是错误')
      })
    },
  },

  'TC-007': {
    title: '设置页说明数据仅本机且不提供账号登录入口',
    async run(driver) {
      await withApp(driver, { ai: 'unset' }, async app => {
        const view = await app.open('settings')
        assert.equal(view.screen, 'settings')

        const text = await app.bodyText()
        assert.ok(text.includes('仅本机'), '设置页应说明数据只保存在本机（R17）')
        assert.ok(
          text.includes('不需要登录') || text.includes('不要求注册或登录'),
          '设置页应写明无需账号，而不是要求登录（R18）',
        )

        assert.deepEqual(await app.loginPrompts(), [], '设置页不应提供或要求登录、注册入口')
      })
    },
  },

  // ---------- AC-1.2 课程入库后按名称找到并打开、最近学习指向正确 ----------

  'TC-010': {
    title: '课程入库后按名称在课程库列出并可打开',
    async run(driver) {
      await withApp(driver, { ai: 'unset' }, async app => {
        const name = 'Rust 命令行工具入门'
        const seeded = await app.seedCourse({ name })

        const state = await app.libraryState()
        const listed = state.courses.filter(course => course.id === seeded.id)
        assert.equal(listed.length, 1, '入库的课程应出现在课程库中且只出现一次')
        assert.equal(listed[0].name, name, '课程库应按原名称显示课程')

        const opened = await app.openCourse({ name })
        assert.equal(opened.id, seeded.id, '按名称打开应命中该课程')
      })
    },
  },

  'TC-011': {
    title: '按名称打开的课程页属于该课程本身',
    async run(driver) {
      await withApp(driver, { ai: 'unset' }, async app => {
        const { first, second } = await seedTwo(app)
        await app.studyTask({ courseName: second.name, taskId: 'B-T2' })

        const opened = await app.openCourse({ name: first.name })
        assert.equal(opened.id, first.id, '按名称打开应命中该课程')
        assert.equal(opened.name, first.name, '打开后的课程页应属于该课程本身')
        assert.equal(opened.position?.courseId, first.id, '页面标识应指向该课程')
        assert.notEqual(opened.position?.taskId, 'B-T2', '不应把另一门课程的任务带进来')
        assert.ok(
          opened.position?.taskId === null || String(opened.position?.taskId).startsWith('A-'),
          '任务位置要么没有（该课程无正式学习记录），要么属于该课程自己',
        )

        const recent = await app.recentLearning()
        assert.equal(recent?.courseId, second.id, '仅打开课程不应改写最近学习指向')
        assert.equal(recent?.taskId, 'B-T2', '最近学习应仍指向最后实际学习的任务')
      })
    },
  },

  'TC-012': {
    title: '两门课程分别学习后最近学习指向最后实际学习的一门',
    async run(driver) {
      await withApp(driver, { ai: 'unset' }, async app => {
        const { first, second } = await seedTwo(app)
        await app.studyTask({ courseName: first.name, taskId: 'A-T1' })
        await app.studyTask({ courseName: second.name, taskId: 'B-T2' })

        const recent = await app.recentLearning()
        assert.ok(recent, '已有学习记录时最近学习不应为空')
        assert.equal(recent.courseId, second.id, '最近学习应指向最后一次实际学习的课程')
        assert.equal(recent.taskId, 'B-T2', '最近学习应指向该课程最后进入的任务')
      })
    },
  },

  'TC-013': {
    title: '最近学习不混用另一门课程的进度',
    async run(driver) {
      await withApp(driver, { ai: 'unset' }, async app => {
        const { first, second } = await seedTwo(app)
        await app.studyTask({ courseName: first.name, taskId: 'A-T1' })
        await app.studyTask({ courseName: second.name, taskId: 'B-T1' })

        const recent = await app.recentLearning()
        assert.equal(recent?.courseId, second.id, '前置：最近学习指向课程 B')
        assert.equal(recent?.taskId, 'B-T1', '前置：最近学习任务为 B-T1')

        const openedFirst = await app.openCourse({ name: first.name })
        assert.equal(openedFirst.id, first.id, '打开课程 A 应进入课程 A')
        assert.equal(openedFirst.position?.courseId, first.id, '课程 A 不应带上课程 B 的位置')
        assert.notEqual(openedFirst.position?.taskId, 'B-T1', '课程 A 不应出现课程 B 的任务编号')

        const afterOpen = await app.recentLearning()
        assert.equal(afterOpen?.courseId, second.id, '打开课程 A 不应把最近学习改写为课程 A')
        assert.equal(afterOpen?.taskId, 'B-T1', '打开课程 A 不应改动最近学习的任务')
      })
    },
  },

  'TC-014': {
    title: '多次来回切换后最近学习等于最后一次实际学习',
    async run(driver) {
      await withApp(driver, { ai: 'unset' }, async app => {
        const { first, second } = await seedTwo(app)
        const visits = [
          { course: first, taskId: 'A-T1' },
          { course: second, taskId: 'B-T1' },
          { course: first, taskId: 'A-T2' },
          { course: second, taskId: 'B-T2' },
          { course: first, taskId: 'A-T1' },
        ]
        for (const visit of visits) {
          await app.studyTask({ courseName: visit.course.name, taskId: visit.taskId })
          const recent = await app.recentLearning()
          assert.equal(recent?.courseId, visit.course.id, `切到 ${visit.course.name} 后最近学习应随之更新`)
          assert.equal(recent?.taskId, visit.taskId, `最近学习任务应等于 ${visit.taskId}`)
        }
      })
    },
  },

  'TC-015': {
    title: '课程名称含中文空格标点时原样显示并可按名称定位',
    async run(driver) {
      await withApp(driver, { ai: 'unset' }, async app => {
        const name = 'Rust 入门 · 第 2 版（Beta）'
        const seeded = await app.seedCourse({ name })

        const state = await app.libraryState()
        assert.equal(state.courses.find(course => course.id === seeded.id)?.name, name,
          '名称应原样显示，不做截断或转义变形')

        const opened = await app.openCourse({ name })
        assert.equal(opened.id, seeded.id, '含标点与全角字符的名称应可按名称定位')
      })
    },
  },

  'TC-016': {
    title: '课程库按名称查找相似课程不串课',
    async run(driver) {
      await withApp(driver, { ai: 'unset' }, async app => {
        const base = await app.seedCourse({ name: 'Rust 入门' })
        const extended = await app.seedCourse({ name: 'Rust 入门 2' })

        const broad = await app.searchLibrary('Rust')
        assert.deepEqual(
          [...broad].sort(),
          ['Rust 入门', 'Rust 入门 2'].sort(),
          '按关键字查找应同时列出两门相似课程',
        )

        const narrow = await app.searchLibrary('Rust 入门 2')
        assert.deepEqual(narrow, ['Rust 入门 2'], '按完整名称查找只应保留目标课程')

        const openedExtended = await app.openCourse({ name: 'Rust 入门 2' })
        assert.equal(openedExtended.id, extended.id, '较长名称应定位到自身而不是短名称课程')

        const openedBase = await app.openCourse({ name: 'Rust 入门' })
        assert.equal(openedBase.id, base.id, '短名称课程应定位到自身，不匹配更长的相似名称')
      })
    },
  },

  /**
   * TC-017（作者试学不写最近学习）依赖 #8 课程创作工作台的试学入口，当前构建没有可驱动的
   * 试学行为；该用例在用例库中改为人工项，待 #8 交付后执行，避免空转变假通过。
   */

  'TC-019': {
    title: '课程库非空但无学习记录时不渲染最近学习',
    async run(driver) {
      await withApp(driver, { ai: 'unset' }, async app => {
        const { first, second } = await seedTwo(app)
        assert.equal(await app.recentLearning(), null, '前置：没有任何正式学习记录')

        const home = await app.open('home')
        const homeRecent = home.entries.filter(
          entry => entry.kind === 'recent-learning' || entry.kind === 'progress',
        )
        assert.deepEqual(homeRecent, [], '有课程但无学习记录时不应渲染最近学习区域（D12）')

        const homeActions = home.entries.filter(entry => entry.id.startsWith('course:'))
        assert.equal(homeActions.length, 2, '首页应列出两门课程')
        for (const action of homeActions) {
          assert.equal(action.label, '开始学习', '无学习记录的课程主操作应为「开始学习」')
          assert.ok(action.path && !action.path.includes('task='), '「开始学习」不应携带任务参数')
        }

        const library = await app.open('library')
        const libraryActions = library.entries.filter(entry => entry.id.startsWith('course:'))
        assert.equal(libraryActions.length, 2, '课程库应列出两门课程')
        for (const action of libraryActions) {
          assert.equal(action.label, '开始学习', '课程库中无记录的课程也应显示「开始学习」')
        }
      })
    },
  },

  'TC-026': {
    title: '课程入库与新建课程入口不生成最近学习记录',
    async run(driver) {
      await withApp(driver, { ai: 'unset' }, async app => {
        await app.seedCourse({ name: '仅入库课程' })
        assert.equal(
          await app.recentLearning(),
          null,
          '课程入库本身不得生成最近学习记录（D12：导入不写记录）',
        )

        await app.open('home')
        const created = await app.clickPageAction('create')
        assert.ok(
          created.hash.includes('/author/new'),
          '「新建课程」应进入创作页（#8 占位）',
        )
        assert.equal(
          await app.recentLearning(),
          null,
          '进入新建课程（草稿入口）不得生成最近学习记录（D12）',
        )

        const home = await app.open('home')
        assert.deepEqual(
          home.entries.filter(entry => entry.kind === 'recent-learning'),
          [],
          '仍不应出现最近学习区域',
        )
      })
    },
  },

  'TC-018': {
    title: '最近学习指向的课程被移除后不虚构记录',
    async run(driver) {
      await withApp(driver, { ai: 'unset' }, async app => {
        const { first, second } = await seedTwo(app)
        await app.studyTask({ courseName: first.name, taskId: 'A-T1' })

        await app.removeCourse({ name: first.name })

        const state = await app.libraryState()
        assert.ok(!state.courses.some(course => course.id === first.id), '被移除的课程不应仍出现在课程库')
        assert.ok(state.courses.some(course => course.id === second.id), '其余课程应不受影响')

        const recent = await app.recentLearning()
        assert.ok(recent === null || recent.courseId !== first.id,
          '最近学习不得继续指向已被移除的课程')
      })
    },
  },

  // ---------- AC-1.3 关闭重开后本机课程与记录可用、继续学习回到对应任务 ----------

  'TC-020': {
    title: '重启后已导入课程仍在课程库并可打开',
    async run(driver) {
      await withApp(driver, { ai: 'unset' }, async app => {
        const seeded = await app.seedCourse({ name: '本机持久化验证课程' })
        await app.restart()

        const state = await app.libraryState()
        assert.ok(state.courses.some(course => course.id === seeded.id && course.name === '本机持久化验证课程'),
          '重启后本机课程应仍可用（R17、AC-1.3）')

        const opened = await app.openCourse({ name: seeded.name })
        assert.equal(opened.id, seeded.id, '重启后课程应仍可打开')
      })
    },
  },

  'TC-021': {
    title: '重启后继续学习返回重启前的任务',
    async run(driver) {
      await withApp(driver, { ai: 'unset' }, async app => {
        const seeded = await app.seedCourse({ name: '中断续学课程' })
        await app.studyTask({ courseName: seeded.name, taskId: 'T2' })
        await app.restart()

        const recent = await app.recentLearning()
        assert.equal(recent?.courseId, seeded.id, '重启后最近学习应仍指向该课程')
        assert.equal(recent?.taskId, 'T2', '重启后最近学习应返回重启前的任务')

        const opened = await app.openCourse({ name: seeded.name })
        assert.equal(opened.position?.taskId, 'T2', '继续学习应回到重启前的任务位置')
      })
    },
  },

  'TC-022': {
    title: '重启后打开课程不跳到其他课程且最近学习指向不变',
    async run(driver) {
      await withApp(driver, { ai: 'unset' }, async app => {
        const { first, second } = await seedTwo(app)
        await app.studyTask({ courseName: first.name, taskId: 'A-T2' })
        await app.studyTask({ courseName: second.name, taskId: 'B-T1' })
        await app.restart()

        const openedFirst = await app.openCourse({ name: first.name })
        assert.equal(openedFirst.id, first.id, '课程 A 重启后打开不得跳到其他课程')
        assert.equal(openedFirst.position?.courseId, first.id, '课程 A 重启后不得跳到其他课程')
        assert.notEqual(openedFirst.position?.taskId, 'B-T1', '课程 A 不得混入课程 B 的任务')

        const recent = await app.recentLearning()
        assert.equal(recent?.courseId, second.id, '最近学习仍应指向最后实际学习的课程 B')
        assert.equal(recent?.taskId, 'B-T1', '最近学习任务应与重启前一致')

        const openedSecond = await app.openCourse({ name: second.name })
        assert.equal(openedSecond.id, second.id, '课程 B 也应打开自己的页面')
        assert.notEqual(openedSecond.position?.taskId, 'A-T2', '课程 B 不得混入课程 A 的任务')
      })
    },
  },

  'TC-023': {
    title: '异常终止后重新打开课程可用且进度不损坏',
    async run(driver) {
      await withApp(driver, { ai: 'unset' }, async app => {
        const seeded = await app.seedCourse({ name: '异常退出恢复课程' })
        await app.studyTask({ courseName: seeded.name, taskId: 'T2' })

        await app.crashAndRelaunch()

        const state = await app.libraryState()
        assert.ok(state.courses.some(course => course.id === seeded.id),
          '异常终止后已入库课程仍应可用，数据不得损坏')

        const recent = await app.recentLearning()
        assert.ok(recent, '异常终止后应仍能接续，最近学习不得丢失')
        assert.equal(recent.courseId, seeded.id, '恢复后最近学习应指向该课程')
        assert.ok(['T1', 'T2'].includes(recent.taskId),
          '恢复位置应是该课程已保存过的任务之一，不得指向不存在的任务')
      })
    },
  },

  'TC-024': {
    title: '重启后未配置 AI 且断网仍可打开课程阅读且不写记录',
    async run(driver) {
      await withApp(driver, { ai: 'unset', network: 'offline' }, async app => {
        const seeded = await app.seedCourse({ name: '离线阅读课程' })
        await app.restart()

        const ai = await app.aiState()
        assert.equal(ai.configured, false, '前置：重启后仍未配置 AI')

        const opened = await app.openCourse({ name: seeded.name })
        assert.equal(opened.id, seeded.id, 'AI 不可用且断网时应仍可打开课程阅读（R26）')
        assert.equal(opened.name, seeded.name, '课程页应显示该课程名称')

        const text = await app.bodyText()
        assert.ok(text.includes(seeded.name), '课程页应可在离线状态阅读到课程名称与入口说明')
        assert.equal(
          await app.recentLearning(),
          null,
          '仅打开未学习的课程阅读不得生成最近学习记录（D12）',
        )
      })
    },
  },

  'TC-025': {
    title: '连续多次重启后最近学习指向保持稳定',
    async run(driver) {
      await withApp(driver, { ai: 'unset' }, async app => {
        const seeded = await app.seedCourse({ name: '多次重启课程' })
        await app.studyTask({ courseName: seeded.name, taskId: 'T1' })

        for (const round of [1, 2, 3]) {
          await app.restart()
          const recent = await app.recentLearning()
          assert.equal(recent?.courseId, seeded.id, `第 ${round} 次重启后最近学习应仍指向该课程`)
          assert.equal(recent?.taskId, 'T1', `第 ${round} 次重启后最近学习任务应保持不变`)
        }
      })
    },
  },
}

async function main() {
  const test = CASES[selector]
  if (!test) {
    console.error(`未知用例选择器：${selector}；可用：${Object.keys(CASES).join(', ')}`)
    process.exitCode = 2
    return
  }

  const driver = await loadDriver()
  if (!driver.available) {
    process.stdout.write(`RDD_SKIP ${selector} ${driver.reason || '适配层未绑定实现'}\n`)
    return
  }

  await test.run(driver)
  process.stdout.write(`RDD_PASS ${selector}\n`)
}

main().catch(error => {
  console.error(`用例 ${selector} 未通过：${error?.message ?? error}`)
  if (error?.stack) console.error(error.stack)
  process.exitCode = 1
})
