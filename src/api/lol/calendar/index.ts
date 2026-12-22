import httpClient from '@/utils/axios'
import type { ApiResult, PageResult, PageParam } from '@/api/types'
import type { TagOptionGroupVO } from '@/api/system/tag/types'
import type { Activity, CalendarQuery } from './types'

interface SyncResult {
  name: string
  created: number
  updated: number
  skipped: number
  failed: number
  messages: string[]
}

const base = '/lol/calendar/activity'

export const syncActivities = (source: string) =>
  httpClient.post<ApiResult<SyncResult[]>>(base + '/sync', null, {
    params: { source },
    timeout: 300000
  })

export const getCalendarTags = () => httpClient.get<ApiResult<TagOptionGroupVO[]>>(base + '/tags')

export const pageActivities = (params: CalendarQuery & PageParam) => {
  const { tagIds, ...rest } = params
  return httpClient.get<ApiResult<PageResult<Activity>>>(base + '/page', {
    params: {
      ...rest,
      tagIds: tagIds?.length ? tagIds.join(',') : undefined
    }
  })
}

export const getActivity = (id: number) => httpClient.get<ApiResult<Activity>>(base + '/' + id)
export const createActivity = (data: Activity) => httpClient.post<ApiResult<void>>(base, data)
export const editActivity = (data: Activity) => httpClient.put<ApiResult<void>>(base, data)
export const changeStatus = (id: number, action: 'publish' | 'offline') =>
  httpClient.patch<ApiResult<void>>(base + '/' + id + '/' + action)
export const deleteActivity = (id: number) => httpClient.delete<ApiResult<void>>(base + '/' + id)
