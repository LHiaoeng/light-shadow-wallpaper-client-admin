import mitt from 'mitt'
import type {
  AnnouncementCloseMessage,
  AnnouncementPushMessage
} from '@/api/notify/announcement/types'
import type { DictChangeMessage } from '@/api/system/dict/types'

type Events = {
  // 切换语言
  'switch-language': string
  // 推送公告
  'announcement-push': AnnouncementPushMessage
  // 关闭公告
  'announcement-close': AnnouncementCloseMessage
  // 打开界面布局设置抽屉
  'open-setting-drawer': void
  // 字典数据变更
  'dict-change': DictChangeMessage
}

export const emitter = mitt<Events>()
