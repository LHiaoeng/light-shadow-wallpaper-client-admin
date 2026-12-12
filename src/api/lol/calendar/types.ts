export const statuses = { DRAFT: '草稿', PUBLISHED: '已发布', OFFLINE: '已下架' }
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
  redeemCodes: { code: string; effectiveDate?: string; note?: string }[]
  updateTime?: string
}
