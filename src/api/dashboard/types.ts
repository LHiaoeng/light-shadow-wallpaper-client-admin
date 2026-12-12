/**
 * 工作台统计数据
 */
export interface DashboardStatisticsVO {
  // 图片壁纸总数
  imageWallpaperTotal: number
  // 视频壁纸总数
  videoWallpaperTotal: number
  // 今日新增壁纸
  wallpaperToday: number
  // 普通用户总数
  userTotal: number
  // 今日注册用户
  userToday: number
  registrationTrend?: DailyRegistration[]
  activityTrend: DailyActivity[]
}

export interface DailyRegistration {
  registrationDate: string
  userCount: number
}

export interface DailyActivity {
  statDate: string
  clientId: 'breadj_web' | 'breadj_windows'
  pageViews: number
  activeInstances: number
}
