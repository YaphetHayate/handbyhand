/**
 * 桌面工作台测试驱动接缝（QA 所有，不是产品接口）
 *
 * 用途：把「用户可感知的行为断言」与「具体实现形态」隔开。用例脚本只依赖本文件导出的
 * driver / session 契约；实现落地后由绑定模块把契约翻译成对真实应用的驱动（UI 自动化、
 * IPC、CLI 或数据面观察均可），用例主体一行不改。
 *
 * 测试先行阶段（task.phase=DESIGN，实现尚未交付）：未绑定绑定模块，driver.available=false，
 * 用例脚本据此 skip 并注明「待 DEV 交付」。
 *
 * 验证阶段（task.phase=VERIFY）：设置环境变量 HBB_DESKTOP_ADAPTER 指向绑定模块
 * （项目相对路径或绝对路径），同一条 rdd-test run 命令即自动激活全部用例。
 * 绑定模块契约：导出 async function createDesktopDriver() → driver
 *
 * driver = {
 *   available: boolean,            // 绑定可用性；false 时用例 skip
 *   reason?: string,               // skip 原因，写进运行日志
 *   launch(options) → session      // 启动应用并使用一份全新的本机 profile
 * }
 *
 * options = {
 *   ai?: 'unset' | 'configured',   // AI 服务配置状态，默认 'unset'
 *   network?: 'online' | 'offline' // 网络状态，默认 'online'（本机能力不得依赖网络，见 R17）
 * }
 *
 * session = {
 *   以下方法描述用户动作与可观测结果，不含实现细节：
 *
 *   loginPrompts() → Array<{kind}>                       启动后实际出现的登录/注册界面，期望 []
 *   open(screen) → {screen, title, entries: Entry[]}     screen ∈ 'home' | 'library' | 'settings'
 *   libraryState() → {courses: Course[], emptyHints: {import: Entry|null, create: Entry|null}}
 *   seedCourse({name}) → Course                         以应用自身途径（导入或创建）使课程入库；
 *                                                        入库来源不得改变判定（R02、R07）
 *   openCourse({name}) → {id, name, position: Position} 按名称打开课程，返回该课程的学习位置
 *   currentNav() → string|null                          当前高亮导航项路径（aria-current=page）
 *   searchLibrary(query) → string[]                     在课程库按名称查找，返回可见课程名
 *   clickPageAction('import'|'create'|'ai') → {hash, authorPage}  点击页面主操作入口后的落点
 *   bodyText() → string                                 当前页面可见文本（文案判定用）
 *   studyTask({courseName, taskId}) → void              进入该任务的正式学习（写正式进度，归 #4）
 *   previewCourse({courseName, taskId}) → void          作者试学；不得写正式进度与最近学习（#8）。
 *                                                       试学入口未交付时必须报错，不得空转成假通过
 *   recentLearning() → {courseId, courseName, taskId}|null
 *   aiState() → {configured: boolean, entryBlocked: boolean}  未配置时不得阻塞无关入口（R26）
 *   setNetwork('online'|'offline') → void
 *   restart() → void                                    正常关闭并从同一 profile 重新启动
 *   crashAndRelaunch() → void                           强制终止进程后从同一 profile 重新启动
 *   removeCourse({name}) → void                         移除课程（课程包管理归 #3）
 *   close() → void                                      结束会话并清理临时 profile
 * }
 *
 * Entry  = {id, label, kind: 'navigation'|'action'|'recent-learning'|'progress'|'ai', enabled: boolean}
 * Course  = {id, name}
 * Position = {courseId, courseName, taskId, taskTitle}
 */

import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export const SCREENS = Object.freeze(['home', 'library', 'settings'])

/** 实现缺席或适配能力未交付时抛出，便于区分「用例失败」与「实现未到」 */
export class NotDelivered extends Error {
  constructor(capability) {
    super(`待 DEV 交付：${capability}`)
    this.name = 'NotDelivered'
  }
}

const PENDING = [
  ['launch', '桌面应用启动与本地会话'],
  ['loginPrompts', '启动后登录/注册界面探测'],
  ['open', '首页 / 课程库 / 设置导航'],
  ['libraryState', '课程库内容与空状态入口'],
  ['seedCourse', '课程入库（导入或创建）'],
  ['openCourse', '按名称打开课程'],
  ['studyTask', '正式学习位置'],
  ['previewCourse', '作者试学'],
  ['recentLearning', '最近学习指向'],
  ['aiState', 'AI 服务配置状态'],
  ['setNetwork', '网络状态切换'],
  ['restart', '正常重启后本机数据恢复'],
  ['crashAndRelaunch', '异常终止后本机数据恢复'],
  ['removeCourse', '课程移除'],
  ['close', '会话关闭与 profile 清理'],
]

function placeholder(reason) {
  const driver = { available: false, reason }
  for (const [name, capability] of PENDING) {
    driver[name] = async () => {
      throw new NotDelivered(capability + '（' + name + '）')
    }
  }
  return driver
}

/**
 * 载入驱动：未配置绑定模块时返回占位驱动（available=false）。
 * 绑定模块加载失败属于测试基础设施故障，直接抛出，不伪装成 skip。
 */
export async function loadDriver() {
  const binding = process.env.HBB_DESKTOP_ADAPTER?.trim()
  if (!binding) {
    return placeholder(
      '适配层未绑定实现（未设置 HBB_DESKTOP_ADAPTER）；用例以测试先行形态登记，待实现交付后同命令复跑激活',
    )
  }

  const file = resolve(process.cwd(), binding)
  let mod
  try {
    mod = await import(pathToFileURL(file).href)
  } catch (error) {
    throw new Error(`适配层绑定加载失败：${file} —— ${error.message}`)
  }
  if (typeof mod.createDesktopDriver !== 'function') {
    throw new Error(`适配层绑定需导出 async function createDesktopDriver()：${file}`)
  }

  const driver = await mod.createDesktopDriver()
  if (!driver || typeof driver.launch !== 'function') {
    throw new Error(`createDesktopDriver() 需返回带 launch(options) 的驱动：${file}`)
  }
  return { available: true, reason: '', ...driver }
}
