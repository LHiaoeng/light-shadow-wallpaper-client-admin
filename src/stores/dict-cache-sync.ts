export interface DictCacheSyncDeps<TDictData> {
  hasMemoryCache: (dictCode: string) => boolean
  removePersisted: (dictCode: string) => void
  fetchDict: (dictCode: string) => Promise<TDictData | undefined>
  applyDict: (dictCode: string, dictData: TDictData) => void
  nextToken: (dictCode: string) => number
  isLatestToken: (dictCode: string, token: number) => boolean
}

/**
 * 刷新指定字典的本地缓存：
 * 1. 先清理持久化缓存与 hash，保证未加载字典下次读取一定拉取最新数据；
 * 2. 若内存缓存已存在，不删除内存键（避免已挂载下拉组件闪空），而是原地重拉并用 token 防止旧响应覆盖新响应。
 */
export async function refreshDictCacheEntry<TDictData>(
  dictCode: string,
  deps: DictCacheSyncDeps<TDictData>
): Promise<boolean> {
  const normalizedCode = dictCode?.trim()
  if (!normalizedCode) {
    return false
  }

  deps.removePersisted(normalizedCode)

  if (!deps.hasMemoryCache(normalizedCode)) {
    return false
  }

  const token = deps.nextToken(normalizedCode)
  const latestData = await deps.fetchDict(normalizedCode)
  if (!latestData || !deps.isLatestToken(normalizedCode, token)) {
    return false
  }

  deps.applyDict(normalizedCode, latestData)
  return true
}

/**
 * 从 WebSocket dict-change 事件载荷中提取 dictCode
 */
export function extractDictChangeCode(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') {
    return null
  }
  const dictCode = (payload as { dictCode?: unknown }).dictCode
  if (typeof dictCode !== 'string') {
    return null
  }
  const trimmed = dictCode.trim()
  return trimmed.length > 0 ? trimmed : null
}
