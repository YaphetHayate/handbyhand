import { z } from 'zod'

/**
 * 课程库条目：由课程包模块（#3）在导入成功后登记，#1 只负责存储与展示。
 * `courseId` 是库内主键；`contentDir` 是 courses/ 下的相对目录名。
 */
export const libraryEntrySchema = z.object({
  courseId: z.string().min(1).max(128),
  title: z.string().trim().min(1).max(200),
  summary: z.string().max(500),
  chapterCount: z.number().int().min(0),
  packageVersion: z.number().int().min(1),
  contentDir: z
    .string()
    .min(1)
    .max(128)
    .regex(/^[A-Za-z0-9._-]+$/),
  importedAt: z.string().datetime(),
})

export type LibraryEntry = z.infer<typeof libraryEntrySchema>

/** 登记入参：importedAt 由主进程在登记时生成，调用方不得伪造。 */
export const libraryRegisterSchema = libraryEntrySchema.omit({ importedAt: true })

export type LibraryRegisterInput = z.infer<typeof libraryRegisterSchema>

/**
 * 最近学习：全库唯一指针，只反映 #4 写入的「实际进入正式任务」记录。
 * 导入课程、作者试学、创建草稿都不得写入（D12）。
 */
export const recentLearningSchema = z.object({
  courseId: z.string().min(1),
  taskId: z.string().min(1).nullable(),
  taskTitle: z.string().min(1).max(200),
  studiedAt: z.string().datetime(),
})

export type RecentLearning = z.infer<typeof recentLearningSchema>

export const courseIdSchema = z.string().min(1).max(128)
export const settingsNamespaceSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .regex(/^[A-Za-z0-9._-]+$/)
