import httpClient from '@/utils/axios'
import type { ApiResult } from '@/api/types'
import type { BaiduDiskAuthorizeUrl, BaiduDiskTokenInfo } from './types'

export function getBaiduDiskAuthorizeUrl() {
  return httpClient.get<ApiResult<BaiduDiskAuthorizeUrl>>('/baidudisk/auth/authorize-url')
}

export function getBaiduDiskTokenInfo() {
  return httpClient.get<ApiResult<BaiduDiskTokenInfo | null>>('/baidudisk/auth/token')
}

export function refreshBaiduDiskToken() {
  return httpClient.post<ApiResult<BaiduDiskTokenInfo>>('/baidudisk/auth/refresh')
}
