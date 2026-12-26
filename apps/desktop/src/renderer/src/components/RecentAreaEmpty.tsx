/**
 * 最近学习区域的空槽位（D12）。
 *
 * 无真实学习记录时整段不渲染：导入课程、作者试学、创建草稿都不会生成该记录。
 * UX 在「空态文案」与「整段隐藏」两稿对齐后选择了隐藏；若后续改选空态，只改本组件，
 * 判定逻辑（resolveEffectiveRecent）与调用方不动。
 */
export function RecentAreaEmpty(): null {
  return null
}
