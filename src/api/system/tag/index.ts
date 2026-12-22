import httpClient from '@/utils/axios'
import type { ApiResult, PageParam, PageResult } from '@/api/types'
import type { SysTagDTO, SysTagGroupDTO, SysTagGroupVO, SysTagQuery, SysTagVO } from './types'

const base = '/system/tag'

export const listTagGroups = () => httpClient.get<ApiResult<SysTagGroupVO[]>>(base + '/group/list')

export const createTagGroup = (data: SysTagGroupDTO) =>
  httpClient.post<ApiResult<void>>(base + '/group', data)

export const updateTagGroup = (data: SysTagGroupDTO) =>
  httpClient.put<ApiResult<void>>(base + '/group', data)

export const deleteTagGroup = (id: number) =>
  httpClient.delete<ApiResult<void>>(base + '/group/' + id)

export const pageTags = (params: SysTagQuery & PageParam) =>
  httpClient.get<ApiResult<PageResult<SysTagVO>>>(base + '/page', { params })

export const createTag = (data: SysTagDTO) => httpClient.post<ApiResult<void>>(base, data)

export const updateTag = (data: SysTagDTO) => httpClient.put<ApiResult<void>>(base, data)

export const deleteTag = (id: number) => httpClient.delete<ApiResult<void>>(base + '/' + id)
