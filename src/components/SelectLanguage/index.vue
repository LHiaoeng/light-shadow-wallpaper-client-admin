<template>
  <a-dropdown placement="bottomRight">
    <span
      class="select-language-trigger"
      role="button"
      tabindex="0"
      :aria-label="rawI18nText('adminLogin.switchLanguage', '切换语言')"
    >
      <TranslationOutlined style="font-size: 18px" />
    </span>

    <template #overlay>
      <a-menu :selected-keys="[i18nStore.language]">
        <a-menu-item
          v-for="language of supportLanguage"
          :key="language.lang"
          @click="switchLanguage(language.lang)"
        >
          <span role="img" :aria-label="language.title" style="margin-right: 8px">
            {{ language.symbol }}
          </span>
          {{ language.title }}
        </a-menu-item>
      </a-menu>
    </template>
  </a-dropdown>
</template>
<script setup lang="ts">
import { TranslationOutlined } from '@ant-design/icons-vue'
import { useI18nStore } from '@/stores/i18n-store'
import { loadLanguageAsync } from '@/locales'
import { useUserStore } from '@/stores/user-store'
import { generatorDynamicRouter } from '@/router/dynamic-routes'
import router, { resetRouter } from '@/router'
import { emitter } from '@/hooks/mitt'
import { useAdminI18n } from '@/hooks/i18n'
import { supportLanguage } from '@/config'

const i18nStore = useI18nStore()
const userStore = useUserStore()
const { rawI18nText } = useAdminI18n()

const switchLanguage = async (local: string) => {
  // 切换语言
  i18nStore.setLanguage(local)
  // 加载语言文件
  await loadLanguageAsync(local)
  // 发送切换语言事件，多页签会接收此事件，进行多语言切换
  emitter.emit('switch-language', local)
  // 仅在已登录状态下刷新动态菜单，避免登录页触发 401
  if (!userStore.accessToken) return
  try {
    const userMenus = await userStore.fetchUserMenus()
    const dynamicRouter = generatorDynamicRouter(userMenus)
    resetRouter()
    router.addRoute(dynamicRouter)
    emitter.emit('switch-language', local)
  } catch {
    // 忽略未授权或菜单刷新失败
  }
}
</script>

<script lang="ts">
export default {
  name: 'SelectLanguage'
}
</script>
