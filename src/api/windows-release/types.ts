export interface ReleaseMirror {
  provider: string
  label: string
  url: string
  code?: string
  format?: 'exe' | 'zip' | 'folder' | string
  note?: string
}

export interface WindowsReleaseManifest {
  version: string
  architecture: string
  fileName: string
  fileSizeBytes: number
  sha256: string
  publishedAt?: string | null
  primaryDownloadUrl?: string | null
  fallbackDownloadUrl?: string | null
  githubReleaseUrl?: string | null
  mirrors?: ReleaseMirror[]
  changelog?: string
}

export interface WindowsReleaseRecord extends WindowsReleaseManifest {
  id?: number
  baiduArchivePath?: string | null
  alipanArchivePath?: string | null
  status?: 'draft' | 'published' | 'rolled_back' | string
  isCurrent?: boolean
  operatorUserId?: number
  createTime?: string
  updateTime?: string
}

export interface WindowsReleaseCurrent {
  record: WindowsReleaseRecord | null
  manifest: WindowsReleaseManifest | null
}

export interface WindowsReleaseChangelog {
  version: string
  changelog: string
  sourceUrl?: string
}

export interface WindowsReleaseArchiveResponse {
  version: string
  fileName: string
  fileSizeBytes: number
  sha256: string
  sha256SumsContent: string
  baiduArchivePath?: string | null
  alipanArchivePath?: string | null
  nextStepHint?: string
}

export interface WindowsReleasePublishRequest {
  version: string
  architecture?: string
  fileName?: string
  fileSizeBytes?: number | null
  sha256?: string
  primaryDownloadUrl?: string | null
  fallbackDownloadUrl?: string | null
  githubReleaseUrl?: string | null
  mirrors: ReleaseMirror[]
  changelog?: string
}

export interface WindowsReleaseRollbackResponse {
  previousVersion?: string | null
  manifest: WindowsReleaseManifest
  nextStepHint?: string
}

export interface ArchiveProviderStatus {
  provider: 'baidu' | 'alipan' | string
  label: string
  status: 'pending' | 'uploading' | 'succeeded' | 'failed' | string
  phase?: string
  currentFile?: string
  uploadedParts: number
  totalParts: number
  percent: number
  uploadedBytes: number
  totalBytes: number
  remotePath?: string | null
  errorMessage?: string | null
  startedAt?: string | null
  finishedAt?: string | null
}

export interface WindowsReleaseArchiveTask {
  taskId: string
  version: string
  fileName: string
  fileSizeBytes: number
  sha256: string
  sha256SumsContent?: string
  status: 'running' | 'succeeded' | 'partial_failed' | 'failed' | string
  startedAt?: string | null
  finishedAt?: string | null
  nextStepHint?: string | null
  providers: ArchiveProviderStatus[]
}
