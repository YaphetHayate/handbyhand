/**
 * S1 阶段集成验收切片（QA）—— 对应 requirements/desktop.md 与 requirements/overview.md 整体验收判据
 *
 * 判据子集：场景1（无登录启动）、场景5（重启后本地记录保留）。
 * 切片：新安装打开空库与设置；用已有本地课程记录重启，核对课程与最近学习入口。
 *
 * 与单点用例的差别：整条链路在同一次运行、同一份 profile 内连续走完（新建 profile →
 * 空库/设置 → 入库 → 正式学习 → 正常重启 → 课程与最近学习入口），验证阶段交付物的
 * 真实衔接，而不是每个断言各起一份新 profile。
 *
 * 执行入口：node tests/desktop/acceptance-s1.mjs TC-027
 * 退出码 0 且末行 `RDD_PASS TC-027` 视为通过。
 */

import assert from 'node:assert/strict'
import { loadDriver } from './adapter.mjs'

const selector = process.argv[2]
const SLICE_SELECTOR = 'TC-027'
const COURSE_NAME = '集成验收切片课程'
const TASK_ID = 'T3'

async function assertFreshInstall(app) {
  // 场景1：未登录、未配置 AI 的新安装直接进入首页，无需账号
  assert.deepEqual(await app.loginPrompts(), [], '无账号新安装启动后不应出现登录或注册界面（R18）')

  const home = await app.open('home')
  assert.equal(home.screen, 'home', '新安装启动后应可到达首页')
  assert.ok(home.title?.trim(), '首页应有可辨识标题')

  // 空库：明确给出导入与创建入口，且不虚构进度
  const library = await app.libraryState()
  assert.deepEqual(library.courses, [], '新安装课程库应为空')
  for (const hintKey of ['import', 'create']) {
    assert.ok(library.emptyHints?.[hintKey]?.label?.trim(), `空库应给出「${hintKey}」入口`)
    assert.notEqual(library.emptyHints[hintKey].enabled, false, `空库的「${hintKey}」入口应可用`)
  }
  assert.equal(await app.recentLearning(), null, '无记录时最近学习应为空，不得虚构（AC-1.1 边界）')

  // 设置：可达，且说明数据仅本机、不要求账号
  const settings = await app.open('settings')
  assert.equal(settings.screen, 'settings', '新安装应可到达设置页')
  const settingsText = await app.bodyText()
  assert.ok(settingsText.includes('仅本机'), '设置页应说明数据只保存在本机（R17）')
  assert.ok(
    settingsText.includes('不需要登录') || settingsText.includes('不要求注册或登录'),
    '设置页应写明无需账号（R18）',
  )
  assert.deepEqual(await app.loginPrompts(), [], '设置页不应要求登录或注册')
}

async function assertLearningRecord(app) {
  // 已有本地课程记录：入库本身不写最近学习，正式学习才写（D12）
  const seeded = await app.seedCourse({ name: COURSE_NAME })
  assert.equal(await app.recentLearning(), null, '仅入库不得生成最近学习记录（D12）')

  await app.studyTask({ courseName: seeded.name, taskId: TASK_ID })

  const home = await app.open('home')
  const recentEntries = home.entries.filter(entry => entry.kind === 'recent-learning')
  assert.equal(recentEntries.length, 1, '有正式学习记录时首页应出现最近学习入口')
  assert.ok(recentEntries[0].label?.trim(), '最近学习入口应有可读文案')

  const courseAction = home.entries.find(entry => entry.id === `course:${seeded.id}`)
  assert.ok(courseAction, '首页应列出该课程')
  assert.equal(courseAction.label, '继续学习', '有记录课程的入口应为「继续学习」')
  assert.ok(
    String(courseAction.path).includes(`task=${TASK_ID}`),
    '继续学习入口应带回上次学习的任务',
  )
  return seeded
}

async function assertRestartKeepsRecord(app, seeded) {
  // 场景5：关闭重开后本机课程与已保存记录仍可用，继续学习返回对应任务
  await app.restart()
  assert.deepEqual(await app.loginPrompts(), [], '重启后不应出现登录或注册界面')

  const library = await app.libraryState()
  const restored = library.courses.find(course => course.id === seeded.id)
  assert.ok(restored, '重启后已入库课程应仍在课程库（R17）')
  assert.equal(restored.name, COURSE_NAME, '重启后课程名称应保持不变')

  const recent = await app.recentLearning()
  assert.equal(recent?.courseId, seeded.id, '重启后最近学习应仍指向该课程')
  assert.equal(recent?.taskId, TASK_ID, '重启后最近学习应保留重启前的任务')

  const home = await app.open('home')
  const recentEntries = home.entries.filter(entry => entry.kind === 'recent-learning')
  assert.equal(recentEntries.length, 1, '重启后首页仍应显示最近学习入口，不得丢失')
  const courseAction = home.entries.find(entry => entry.id === `course:${seeded.id}`)
  assert.equal(courseAction?.label, '继续学习', '重启后该课程入口仍应为「继续学习」')
  assert.ok(
    String(courseAction?.path).includes(`task=${TASK_ID}`),
    '重启后继续学习入口应仍带回同一任务',
  )

  // 继续学习返回对应任务
  const opened = await app.openCourse({ name: COURSE_NAME })
  assert.equal(opened.id, seeded.id, '重启后按名称打开应命中该课程')
  assert.equal(opened.position?.courseId, seeded.id, '课程页归属该课程本身')
  assert.equal(opened.position?.taskId, TASK_ID, '继续学习应回到重启前的任务位置')

  // 重启后设置与课程库仍可达（无登录拦截）
  const settings = await app.open('settings')
  assert.equal(settings.screen, 'settings', '重启后设置页仍应可达')
  assert.deepEqual(await app.loginPrompts(), [], '重启后各入口不应出现登录拦截')
}

async function main() {
  if (selector !== SLICE_SELECTOR) {
    console.error(`未知用例选择器：${selector}；本文件仅提供 ${SLICE_SELECTOR}`)
    process.exitCode = 2
    return
  }

  const driver = await loadDriver()
  if (!driver.available) {
    process.stdout.write(`RDD_SKIP ${selector} ${driver.reason || '适配层未绑定实现'}\n`)
    return
  }

  const app = await driver.launch({ ai: 'unset' })
  try {
    await assertFreshInstall(app)
    const seeded = await assertLearningRecord(app)
    await assertRestartKeepsRecord(app, seeded)
  } finally {
    await app.close()
  }

  process.stdout.write(`RDD_PASS ${selector}\n`)
}

main().catch(error => {
  console.error(`集成验收切片 ${selector} 未通过：${error?.message ?? error}`)
  if (error?.stack) console.error(error.stack)
  process.exitCode = 1
})
