import type { TagItemVO } from '@/api/system/tag/types'

export const syncSources: Record<string, string> = {
  LOL_ACTIVITY_CENTER: '端游活动中心',
  TFT_ACTIVITY_CENTER: '云顶活动中心',
  LOL_SUMMONING_CENTER: '端游召唤中心',
  TFT_SUMMONING_CENTER: '云顶召唤中心',
  XINYUE_GALA: '心悦巅峰盛典',
  XINYUE_HISTORY: '心悦巅峰榜',
  LOL_WEBSITE: '官网活动中心',
  MLOL_ACTIVITY: '掌盟活动中心'
}
export const sources: Record<string, string> = { MANUAL: '人工录入', ...syncSources }
export const statuses = { DRAFT: '草稿', PUBLISHED: '已发布', OFFLINE: '已下架' }
export const internalRoutes = [
  { value: 'MYTHIC_DAILY', label: '神话商城（每日）' },
  { value: 'MYTHIC_WEEKLY', label: '神话商城（每周）' },
  { value: 'MYTHIC_BIWEEKLY', label: '神话商城（每双周）' },
  { value: 'MYTHIC_FEATURED', label: '神话商城（精选）' },
  { value: 'SANCTUM', label: '圣堂' },
  { value: 'TFT_SHOP', label: '云顶商城' },
  { value: 'PRESTIGE_CHROMA', label: '臻彩原画' },
  { value: 'NEWS', label: '资讯' }
]

export const LOCKABLE_FIELD_LABELS = {
  title: '标题',
  startTime: '开始时间',
  endTime: '结束时间',
  allDay: '全天',
  coverUrl: '封面图',
  externalUrl: '活动链接',
  sortOrder: '排序权重'
} as const

export type LockableField = keyof typeof LOCKABLE_FIELD_LABELS

export interface OfficialFieldValues {
  title?: string
  startTime?: string
  endTime?: string | null
  allDay?: boolean
  coverUrl?: string | null
  externalUrl?: string | null
  sortOrder?: number
}

export interface CalendarQuery {
  tagIds?: number[]
  untagged?: boolean
  source?: string
  title?: string
  gameLine?: string
  category?: string
  publishStatus?: keyof typeof statuses
  startDate?: string
  endDate?: string
}

export interface Activity {
  source?: string
  id?: number
  title: string
  gameLine: string
  category?: string
  expectedStatus?: keyof typeof statuses
  publishStatus: keyof typeof statuses
  startTime?: string
  endTime?: string
  earlyStartTime?: string
  earlyChannel?: string
  allDay: boolean
  longTerm: boolean
  pinned: boolean
  sortOrder: number
  summary?: string
  content?: string
  coverUrl?: string
  externalUrl?: string
  internalRoute?: string
  redeemCodes: { code: string; effectiveDate?: string; expireDate?: string; note?: string }[]
  tags?: TagItemVO[]
  tagIds?: number[]
  lockedFields?: LockableField[]
  unlockFields?: LockableField[]
  officialValues?: OfficialFieldValues
  updateTime?: string
}
