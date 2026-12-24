export type DropPlacement = 'before' | 'after'

export interface ReorderDictItemResult<T> {
  changed: boolean
  nextItems: T[]
  itemIds: number[]
}

/**
 * 根据鼠标垂直位置判断落点位于目标行的上方还是下方
 */
export function resolveDropPlacement(
  clientY: number,
  rectTop: number,
  rectHeight: number
): DropPlacement {
  if (rectHeight <= 0) {
    return 'before'
  }
  return clientY < rectTop + rectHeight / 2 ? 'before' : 'after'
}

/**
 * 根据拖拽起点索引、悬停行索引及上下落点，计算移动后的目标数组索引
 */
export function computeDropTargetIndex(
  fromIndex: number,
  overIndex: number,
  placement: DropPlacement
): number {
  if (fromIndex < 0 || overIndex < 0) {
    return fromIndex
  }
  const rawInsertIndex = placement === 'before' ? overIndex : overIndex + 1
  return fromIndex < rawInsertIndex ? rawInsertIndex - 1 : rawInsertIndex
}

/**
 * 按起止索引重排字典项并生成连续的 1..N 展示顺序槽位。
 * 返回新数组且不修改原数组元素，便于请求失败时直接回滚旧快照。
 */
export function reorderDictItemList<T extends { id: number; sort?: number }>(
  items: T[],
  fromIndex: number,
  toIndex: number
): ReorderDictItemResult<T> {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length
  ) {
    return {
      changed: false,
      nextItems: items,
      itemIds: items.map(item => item.id)
    }
  }

  const copied = items.slice()
  const [moved] = copied.splice(fromIndex, 1)
  copied.splice(toIndex, 0, moved)

  const nextItems = copied.map((item, index) => ({
    ...item,
    sort: index + 1
  }))

  return {
    changed: true,
    nextItems,
    itemIds: nextItems.map(item => item.id)
  }
}

/**
 * 计算新建字典项的默认末尾顺序槽位（空列表返回 1）
 */
export function getNextDictItemSort(items: readonly unknown[]): number {
  return items.length + 1
}
