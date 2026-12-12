import { defineStore } from 'pinia'
import { useStorage } from '@vueuse/core'
import { getStorageKey } from '@/utils/storage-utils'

import { defaultSettings } from '#/layout/defaultSettings'
import { appSettings } from '@/config'

// 项目的设置
const projectSetting = Object.assign({}, defaultSettings, appSettings)
const settingStorageKey = getStorageKey('setting')
const themeMigrationKey = getStorageKey('breadj-theme-migrated-v14')

function migrateDefaultThemeColor() {
  if (typeof window === 'undefined' || !window.localStorage) return
  if (window.localStorage.getItem(themeMigrationKey) === '1') return
  try {
    const raw = window.localStorage.getItem(settingStorageKey)
    if (raw) {
      const parsed = JSON.parse(raw)
      const current = typeof parsed?.primaryColor === 'string' ? parsed.primaryColor.toLowerCase() : ''
      if (parsed && (current === '#1890ff' || current === 'daybreak' || current === '#b8550a')) {
        parsed.primaryColor = projectSetting.primaryColor
        window.localStorage.setItem(settingStorageKey, JSON.stringify(parsed))
      }
    }
    window.localStorage.setItem(themeMigrationKey, '1')
  } catch {
    // Ignore malformed legacy storage and let useStorage handle defaults.
  }
}

migrateDefaultThemeColor()

export const useSettingStore = defineStore('settingStore', {
  // 其他配置...
  state: () => ({
    setting: useStorage(settingStorageKey, projectSetting)
  })
})
