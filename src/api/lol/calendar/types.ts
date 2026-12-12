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
export interface CalendarQuery {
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
  redeemCodes: { code: string; effectiveDate?: string; note?: string }[]
  updateTime?: string
}
