<template>
  <pro-layout
    :title="brandName"
    style="min-height: 100vh"
    v-bind="settingStore.setting"
    :collapsed="collapsed"
    :on-collapse="toggleCollapsed"
    :routes="routes"
    :match-menu-keys="menuState.matchMenuKeys"
    :menu="{
      defaultOpenAll: true
    }"
    iconfont-url="//at.alicdn.com/t/font_8d5l8fzk5b87iudi.js"
    :class="className"
    @menu-header-click="toHome"
  >
    <template #logo>
      <img
        src="@/assets/breadj-logo.svg"
        alt="面包集"
        style="width: 28px; height: 28px; object-fit: contain"
      />
    </template>

    <template #rightContentRender>
      <right-content />
    </template>

    <!--    <template #headerContentRender>-->
    <!--      header-->
    <!--      <a-button @click="test">设置</a-button>-->
    <!--      <a-button @click="fixHeader">固定头部</a-button>-->
    <!--    </template>-->

    <template #multiTabRender="props">
      <!-- 公告彩条 -->
      <announcement-ribbon />
      <multi-tab v-bind="props" @fullscreen-change="handleFullScreenChange" />
    </template>

    <!-- default 的 slot 写不写都行，这里主要是为了布局的顺序性 -->
    <template #default>
      <router-layout />
    </template>

    <template #footerRender>
      <ballcat-footer />
    </template>
  </pro-layout>

  <setting-drawer
    v-if="enableLayoutSetting"
    v-model:collapse="settingDrawerCollapse"
    v-model:settings="settingStore.setting"
  />
</template>

<script setup lang="ts">
import BallcatFooter from '@/layouts/components/Footer/BallcatFooter.vue'
import ProLayout from '#/layout/BasicLayout'
import SettingDrawer from '#/layout/components/SettingDrawer'
import MultiTab from '@/layouts/components/MultiTab'
import { useSettingStore } from '@/stores/setting-store'
import type { Key } from 'ant-design-vue/es/_util/type'
import RouterLayout from '@/layouts/RouterLayout.vue'
import { brandName, enableLayoutSetting, enableWebsocket } from '@/config'
import RightContent from '@/layouts/components/RightContent/index.vue'
import AnnouncementRibbon from '@/components/Notify/AnnouncementRibbon.vue'
import useAdminWebSocket from '@/hooks/websocket'
import router from '@/router'
import { emitter } from '@/hooks/mitt'
import { useDictStore } from '@/stores/dict-store'
import { extractDictChangeCode } from '@/stores/dict-cache-sync'
import type { DictChangeMessage } from '@/api/system/dict/types'
import type { RouteRecordNormalized } from 'vue-router'

// 开启 websocket
enableWebsocket && useAdminWebSocket()

const collapsed = ref(false)
const toggleCollapsed = (isCollapsed: boolean) => {
  collapsed.value = isCollapsed
  console.log(collapsed.value)
}

// 设置弹窗的控制
const settingDrawerCollapse = ref(false)
watchEffect(() => {
  console.log(settingDrawerCollapse.value, '切换了开关')
})

// 布局设置
const settingStore = useSettingStore()
watch(
  () => settingStore.setting,
  () => {
    console.log(settingStore.setting)
  },
  { deep: true }
)

const route = useRoute()

const menuState = reactive<{
  selectedKeys: string[]
  matchMenuKeys: string[]
  openKeys: Key[]
}>({
  selectedKeys: [],
  matchMenuKeys: [],
  openKeys: route.matched.filter(r => r.path !== route.path && r.path !== '/').map(r => r.path)
})

watchEffect(() => {
  const matchedRoutes = route.matched
  menuState.selectedKeys = matchedRoutes.filter(x => x.path !== '/').map(x => x.path)
  menuState.matchMenuKeys = matchedRoutes.filter(x => x.path !== '/').map(x => x.path)
})

const routes = ref<RouteRecordNormalized[]>([])
function setRoutes() {
  return (routes.value = router.getRoutes())
}
const dictStore = useDictStore()
const handleDictChange = (payload: DictChangeMessage) => {
  const dictCode = extractDictChangeCode(payload)
  if (dictCode) {
    dictStore.refreshDict(dictCode)
  }
}

setRoutes()
const openSettingDrawer = () => {
  settingDrawerCollapse.value = true
}
emitter.on('switch-language', setRoutes)
emitter.on('open-setting-drawer', openSettingDrawer)
emitter.on('dict-change', handleDictChange)
onUnmounted(() => {
  emitter.off('switch-language', setRoutes)
  emitter.off('open-setting-drawer', openSettingDrawer)
  emitter.off('dict-change', handleDictChange)
})

const toHome = () => {
  router.push({ path: '/' })
}

const className = ref('')
const handleFullScreenChange = (isFullScreen: boolean) => {
  className.value = isFullScreen ? 'ballcat-content-fullscreen' : ''
}
</script>

<style scoped></style>
