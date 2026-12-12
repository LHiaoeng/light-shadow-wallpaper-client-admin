import type { PageParam } from '@/api/types'

export type CustomerPageQuery = PageParam & {
  username?: string
  nickname?: string
  registerClient?: string
  registerMethod?: string
}

export type CustomerPageVO = {
  userId: number
  username: string
  nickname: string
  registerClient?: string | null
  registerMethod?: string | null
  status: number
  createTime: string
}

export type CustomerCreateResult = {
  userId: number
}
