import type { Migration } from './v1'
import { v1 } from './v1'

/** 按版本升序执行；新增迁移只追加，不修改既有版本。 */
export const MIGRATIONS: readonly Migration[] = [v1]
