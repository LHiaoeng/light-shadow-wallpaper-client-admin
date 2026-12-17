import { computed } from 'vue'
import { useStorage } from '@vueuse/core'
import { getStorageKey } from '@/utils/storage-utils'

export type DashboardSectionKey = 'shortcuts' | 'stats' | 'trends'
export type DashboardStatKey =
  | 'userTotal'
  | 'userToday'
  | 'imageWallpaperTotal'
  | 'videoWallpaperTotal'
  | 'wallpaperToday'
export type DashboardTrendKey = 'registration' | 'activity'

export const DEFAULT_SECTION_ORDER: readonly DashboardSectionKey[] = [
  'shortcuts',
  'stats',
  'trends'
]
export const DEFAULT_STAT_ORDER: readonly DashboardStatKey[] = [
  'userTotal',
  'userToday',
  'imageWallpaperTotal',
  'videoWallpaperTotal',
  'wallpaperToday'
]
export const DEFAULT_TREND_ORDER: readonly DashboardTrendKey[] = ['registration', 'activity']

export interface DashboardLayoutState {
  sections: DashboardSectionKey[]
  stats: DashboardStatKey[]
  trends: DashboardTrendKey[]
  shortcuts: Record<string, string[]>
}

const layoutStorageKey = getStorageKey('dashboard-layout')

function createDefaultLayout(): DashboardLayoutState {
  return {
    sections: [...DEFAULT_SECTION_ORDER],
    stats: [...DEFAULT_STAT_ORDER],
    trends: [...DEFAULT_TREND_ORDER],
    shortcuts: {}
  }
}

export function mergeOrder<T extends string>(
  saved: readonly string[] | undefined,
  defaults: readonly T[]
): T[] {
  const validSet = new Set<string>(defaults)
  const seen = new Set<string>()
  const merged: T[] = []

  for (const key of saved ?? []) {
    if (validSet.has(key) && !seen.has(key)) {
      seen.add(key)
      merged.push(key as T)
    }
  }
  for (const key of defaults) {
    if (!seen.has(key)) {
      seen.add(key)
      merged.push(key)
    }
  }
  return merged
}

function isSameOrder(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((item, index) => item === b[index])
}

export function useDashboardLayout() {
  const layout = useStorage<DashboardLayoutState>(layoutStorageKey, createDefaultLayout(), undefined, {
    mergeDefaults: true
  })

  const sectionOrder = computed<DashboardSectionKey[]>({
    get: () => mergeOrder(layout.value?.sections, DEFAULT_SECTION_ORDER),
    set: value => {
      layout.value = {
        ...createDefaultLayout(),
        ...layout.value,
        sections: mergeOrder(value, DEFAULT_SECTION_ORDER)
      }
    }
  })

  const statOrder = computed<DashboardStatKey[]>({
    get: () => mergeOrder(layout.value?.stats, DEFAULT_STAT_ORDER),
    set: value => {
      layout.value = {
        ...createDefaultLayout(),
        ...layout.value,
        stats: mergeOrder(value, DEFAULT_STAT_ORDER)
      }
    }
  })

  const trendOrder = computed<DashboardTrendKey[]>({
    get: () => mergeOrder(layout.value?.trends, DEFAULT_TREND_ORDER),
    set: value => {
      layout.value = {
        ...createDefaultLayout(),
        ...layout.value,
        trends: mergeOrder(value, DEFAULT_TREND_ORDER)
      }
    }
  })

  function getShortcutOrder(groupKey: string, defaultTargets: readonly string[]): string[] {
    return mergeOrder(layout.value?.shortcuts?.[groupKey], defaultTargets)
  }

  function setShortcutOrder(
    groupKey: string,
    targets: readonly string[],
    defaultTargets: readonly string[]
  ) {
    const merged = mergeOrder(targets, defaultTargets)
    const nextShortcuts = { ...(layout.value?.shortcuts ?? {}) }
    if (isSameOrder(merged, defaultTargets)) {
      delete nextShortcuts[groupKey]
    } else {
      nextShortcuts[groupKey] = merged
    }
    layout.value = {
      ...createDefaultLayout(),
      ...layout.value,
      shortcuts: nextShortcuts
    }
  }

  const isDefaultLayout = computed(() => {
    const hasCustomShortcuts = Object.keys(layout.value?.shortcuts ?? {}).length > 0
    return (
      !hasCustomShortcuts &&
      isSameOrder(sectionOrder.value, DEFAULT_SECTION_ORDER) &&
      isSameOrder(statOrder.value, DEFAULT_STAT_ORDER) &&
      isSameOrder(trendOrder.value, DEFAULT_TREND_ORDER)
    )
  })

  function resetLayout() {
    layout.value = createDefaultLayout()
  }

  return {
    sectionOrder,
    statOrder,
    trendOrder,
    getShortcutOrder,
    setShortcutOrder,
    isDefaultLayout,
    resetLayout
  }
}
