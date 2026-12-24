import type { Activity } from '@/api/lol/calendar/types'

export type ActivityProgressStatus = 'ONGOING' | 'EARLY' | 'UPCOMING' | 'ENDED'

export interface ActivityProgressMeta {
  status: ActivityProgressStatus
  label: string
  color: string
}

export const ACTIVITY_PROGRESS_META: Record<ActivityProgressStatus, ActivityProgressMeta> = {
  ONGOING: { status: 'ONGOING', label: '进行中', color: 'green' },
  EARLY: { status: 'EARLY', label: '抢先中', color: 'geekblue' },
  UPCOMING: { status: 'UPCOMING', label: '未开始', color: 'blue' },
  ENDED: { status: 'ENDED', label: '已结束', color: 'default' }
}

const BEIJING_TIME_RE = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/

export function parseBeijingTime(value?: string | null, endOfDay = false): number | null {
  if (!value || typeof value !== 'string') return null
  const match = value.trim().match(BEIJING_TIME_RE)
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const hour = match[4] !== undefined ? Number(match[4]) : endOfDay ? 23 : 0
  const minute = match[5] !== undefined ? Number(match[5]) : endOfDay ? 59 : 0
  const second = match[6] !== undefined ? Number(match[6]) : endOfDay ? 59 : 0

  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59 ||
    second < 0 ||
    second > 59
  ) {
    return null
  }

  // 校验日期未发生月份/天数溢出（如 2026-02-30）
  const check = new Date(Date.UTC(year, month - 1, day, hour, minute, second))
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null
  }

  return Date.UTC(year, month - 1, day, hour - 8, minute, second)
}

export function getActivityProgressStatus(
  activity: Pick<Activity, 'startTime' | 'endTime' | 'earlyStartTime' | 'longTerm'>,
  now = Date.now()
): ActivityProgressMeta | null {
  const earlyMs = parseBeijingTime(activity.earlyStartTime, false)
  const startMs = parseBeijingTime(activity.startTime, false)
  const endMs = parseBeijingTime(activity.endTime, true)

  if (startMs === null) {
    return activity.longTerm ? ACTIVITY_PROGRESS_META.ONGOING : null
  }

  if (earlyMs !== null && earlyMs < startMs) {
    if (now < earlyMs) return ACTIVITY_PROGRESS_META.UPCOMING
    if (now < startMs) return ACTIVITY_PROGRESS_META.EARLY
  } else if (now < startMs) {
    return ACTIVITY_PROGRESS_META.UPCOMING
  }

  if (activity.longTerm || endMs === null) {
    return ACTIVITY_PROGRESS_META.ONGOING
  }

  return now <= endMs + 999 ? ACTIVITY_PROGRESS_META.ONGOING : ACTIVITY_PROGRESS_META.ENDED
}

export const NEW_ACTIVITY_WINDOW_MS = 7 * 86_400_000

export function isNewActivity(
  activity: Pick<Activity, 'startTime' | 'endTime' | 'earlyStartTime' | 'longTerm'>,
  now = Date.now()
): boolean {
  const progress = getActivityProgressStatus(activity, now)
  if (!progress || progress.status === 'UPCOMING' || progress.status === 'ENDED') {
    return false
  }
  if (progress.status === 'EARLY') {
    const earlyMs = parseBeijingTime(activity.earlyStartTime, false)
    return earlyMs !== null && now >= earlyMs && now - earlyMs < NEW_ACTIVITY_WINDOW_MS
  }
  const startMs = parseBeijingTime(activity.startTime, false)
  return startMs !== null && now >= startMs && now - startMs < NEW_ACTIVITY_WINDOW_MS
}

export interface RedeemCodeMeta {
  code: string
  note?: string
  effectiveDate?: string
  periodText: string
  badge: string
  badgeColor: string
}

export interface RedeemCodeSummary {
  total: number
  badgeLabel: string
  badgeColor: string
  items: RedeemCodeMeta[]
}

export function beijingDay(now = Date.now()): string {
  return new Date(now + 8 * 3_600_000).toISOString().slice(0, 10)
}

function formatShortDay(day?: string): string {
  if (!day || day.length < 10) return day || ''
  return `${Number(day.slice(5, 7))}月${Number(day.slice(8, 10))}日`
}

export function getRedeemCodeMeta(
  row: Activity['redeemCodes'][number],
  today = beijingDay()
): RedeemCodeMeta {
  const start = row.effectiveDate?.trim() || ''
  const end = row.expireDate?.trim() || ''
  let periodText = '全期通用'
  if (start && !end) periodText = `${formatShortDay(start)}起可用`
  else if (!start && end) periodText = `截至 ${formatShortDay(end)}`
  else if (start && end) {
    periodText =
      start === end ? formatShortDay(start) : `${formatShortDay(start)} - ${formatShortDay(end)}`
  }
  let badge = ''
  let badgeColor = 'default'
  if (start && start === today) {
    badge = '今日新出'
    badgeColor = 'gold'
  } else if (start && start > today) {
    badge = '预告'
    badgeColor = 'blue'
  }
  return {
    code: row.code,
    note: row.note,
    effectiveDate: start,
    periodText,
    badge,
    badgeColor
  }
}

export function summarizeRedeemCodes(
  rows?: Activity['redeemCodes'],
  now = Date.now()
): RedeemCodeSummary | null {
  if (!rows || !rows.length) return null
  const today = beijingDay(now)
  const items = rows
    .filter(row => row && row.code)
    .map(row => getRedeemCodeMeta(row, today))
    .sort((a, b) => (b.effectiveDate || '').localeCompare(a.effectiveDate || ''))
  if (!items.length) return null
  return {
    total: items.length,
    badgeLabel: `口令×${items.length}`,
    badgeColor: 'gold',
    items
  }
}
