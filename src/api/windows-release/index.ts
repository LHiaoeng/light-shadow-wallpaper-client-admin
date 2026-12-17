import httpClient from '@/utils/axios'
import type { AxiosProgressEvent } from 'axios'
import type { ApiResult } from '@/api/types'
import type {
  WindowsReleaseArchiveResponse,
  WindowsReleaseArchiveTask,
  WindowsReleaseChangelog,
  WindowsReleaseCurrent,
  WindowsReleasePublishRequest,
  WindowsReleaseRecord,
  WindowsReleaseRollbackResponse
} from './types'

export function listWindowsReleases() {
  return httpClient.get<ApiResult<WindowsReleaseRecord[]>>('/windows-release/list')
}

export function getCurrentWindowsRelease() {
  return httpClient.get<ApiResult<WindowsReleaseCurrent>>('/windows-release/current')
}

export function getWindowsReleaseChangelog(version: string) {
  return httpClient.get<ApiResult<WindowsReleaseChangelog>>('/windows-release/changelog', {
    params: { version }
  })
}

export function archiveWindowsRelease(
  formData: FormData,
  onUploadProgress?: (progressEvent: AxiosProgressEvent) => void
) {
  return httpClient.post<ApiResult<WindowsReleaseArchiveResponse>>(
    '/windows-release/archive',
    formData,
    {
      timeout: 0,
      onUploadProgress
    }
  )
}

export function startWindowsReleaseArchiveTask(
  formData: FormData,
  onUploadProgress?: (progressEvent: AxiosProgressEvent) => void
) {
  return httpClient.post<ApiResult<WindowsReleaseArchiveTask>>(
    '/windows-release/archive-tasks',
    formData,
    {
      timeout: 0,
      onUploadProgress
    }
  )
}

export function getWindowsReleaseArchiveTask(taskId: string) {
  return httpClient.get<ApiResult<WindowsReleaseArchiveTask>>(
    `/windows-release/archive-tasks/${encodeURIComponent(taskId)}`
  )
}

export function getLatestWindowsReleaseArchiveTask(version?: string) {
  return httpClient.get<ApiResult<WindowsReleaseArchiveTask | null>>(
    '/windows-release/archive-tasks/latest',
    {
      params: version ? { version } : undefined
    }
  )
}

export function publishWindowsRelease(payload: WindowsReleasePublishRequest) {
  return httpClient.post<ApiResult<WindowsReleaseRecord>>('/windows-release/publish', payload)
}

export function rollbackWindowsRelease(version: string, disableDirectUrl = false) {
  return httpClient.post<ApiResult<WindowsReleaseRollbackResponse>>(
    `/windows-release/rollback/${encodeURIComponent(version)}`,
    null,
    {
      params: { disableDirectUrl }
    }
  )
}
