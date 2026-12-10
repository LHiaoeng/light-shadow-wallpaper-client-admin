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
  // 今日访问量
  visitToday: number
}

export interface DailyRegistration {
  registrationDate: string
  userCount: number
}
