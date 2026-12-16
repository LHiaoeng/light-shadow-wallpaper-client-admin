export interface BaiduDiskAuthorizeUrl {
  authorizeUrl: string
  state: string
}

export interface BaiduDiskTokenInfo {
  id?: number
  sysUserId?: number
  uk?: number | string
  baiduName?: string
  netdiskName?: string
  avatarUrl?: string
  vipType?: number
  expiresIn?: number
  expireTime?: string
  scope?: string
  status?: 'enabled' | 'expired' | 'revoked' | string
  lastRefreshTime?: string
  createTime?: string
  updateTime?: string
}
