<template>
  <div class="dashboard">
    <a-card :bordered="false" :body-style="{ padding: '18px 24px' }">
      <div class="welcome-bar">
        <a-typography-title :level="4" class="welcome-title">{{ greetingTitle }}</a-typography-title>
        <a-space :size="12" align="center" wrap>
          <a-typography-text type="secondary" class="welcome-date">{{ today }}</a-typography-text>
          <template v-if="editing">
            <a-button size="small" :disabled="isDefaultLayout" @click="resetLayout">
              {{ t('dashboard.layout.reset') }}
            </a-button>
            <a-button type="primary" size="small" @click="editing = false">
              {{ t('dashboard.layout.done') }}
            </a-button>
          </template>
          <a-button v-else size="small" @click="editing = true">
            <template #icon><control-outlined /></template>
            {{ t('dashboard.layout.edit') }}
          </a-button>
        </a-space>
      </div>
    </a-card>

    <a-alert v-if="editing" type="info" show-icon :message="t('dashboard.layout.tip')" />

    <vue-draggable
      v-model="sectionOrder"
      :disabled="!editing"
      handle=".section-drag-handle"
      :animation="200"
      ghost-class="dashboard-drag-ghost"
      class="dashboard-sections"
    >
      <div
        v-for="sectionKey in sectionOrder"
        :key="sectionKey"
        class="dashboard-section"
        :class="{ 'is-editing': editing }"
      >
        <div v-if="editing" class="section-edit-bar section-drag-handle">
          <holder-outlined />
          <a-typography-text type="secondary">
            {{ t(`dashboard.section.${sectionKey}`) }}
          </a-typography-text>
        </div>

        <shortcut-grid
          v-if="sectionKey === 'shortcuts'"
          :editing="editing"
          :get-shortcut-order="getShortcutOrder"
          @update-order="setShortcutOrder"
        />

        <stat-cards
          v-else-if="sectionKey === 'stats'"
          v-model:order="statOrder"
          :statistics="statistics"
          :loading="loading"
          :editing="editing"
        />

        <vue-draggable
          v-else-if="sectionKey === 'trends'"
          v-model="trendOrder"
          :disabled="!editing"
          handle=".chart-drag-handle"
          :animation="200"
          ghost-class="dashboard-drag-ghost"
          class="trend-grid"
        >
          <div v-for="trendKey in trendOrder" :key="trendKey" class="trend-item">
            <registration-trend
              v-if="trendKey === 'registration'"
              :days="statistics.registrationTrend"
              :loading="loading"
              :editing="editing"
            />
            <activity-trend
              v-else-if="trendKey === 'activity'"
              :days="statistics.activityTrend"
              :loading="loading"
              :editing="editing"
            />
          </div>
        </vue-draggable>
      </div>
    </vue-draggable>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ControlOutlined, HolderOutlined } from '@ant-design/icons-vue'
import dayjs from 'dayjs'
import { VueDraggable } from 'vue-draggable-plus'
import { useI18n } from 'vue-i18n'
import { getDashboardStatistics } from '@/api/dashboard'
import type { DashboardStatisticsVO } from '@/api/dashboard/types'
import { useUserStore } from '@/stores/user-store'
import ActivityTrend from './components/ActivityTrend.vue'
import RegistrationTrend from './components/RegistrationTrend.vue'
import ShortcutGrid from './components/ShortcutGrid.vue'
import StatCards from './components/StatCards.vue'
import { useDashboardLayout } from './useDashboardLayout'

const { t, locale } = useI18n()
const userStore = useUserStore()
const {
  sectionOrder,
  statOrder,
  trendOrder,
  getShortcutOrder,
  setShortcutOrder,
  isDefaultLayout,
  resetLayout
} = useDashboardLayout()

const editing = ref(false)
const loading = ref(true)
const statistics = ref<DashboardStatisticsVO>({
  imageWallpaperTotal: 0,
  videoWallpaperTotal: 0,
  wallpaperToday: 0,
  userTotal: 0,
  userToday: 0,
  registrationTrend: [],
  activityTrend: []
})

const username = computed(
  () => userStore.userInfo?.nickname || userStore.userInfo?.username || ''
)

const greetingKey = computed(() => {
  const hour = dayjs().hour()
  if (hour < 6) return 'dashboard.welcome.evening'
  if (hour < 12) return 'dashboard.welcome.morning'
  if (hour < 18) return 'dashboard.welcome.afternoon'
  return 'dashboard.welcome.evening'
})

const greetingTitle = computed(() => {
  const greeting = t(greetingKey.value)
  if (!username.value) return greeting
  return t('dashboard.welcome.greetingWithName', {
    greeting,
    name: username.value
  })
})

const today = computed(() => {
  const isZh = String(locale.value).toLowerCase().startsWith('zh')
  return isZh ? dayjs().format('YYYY年MM月DD日') : dayjs().format('MMM D, YYYY')
})

onMounted(async () => {
  try {
    const res = await getDashboardStatistics()
    if (res.code === 200 && res.data) {
      statistics.value = res.data
    }
  } finally {
    loading.value = false
  }
})
</script>

<style scoped lang="less">
@import (reference) 'ant-design-vue/es/style/themes/default.less';

.dashboard {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 8px;
}

.welcome-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
}

.welcome-title {
  margin-bottom: 0;
}

.welcome-date {
  font-variant-numeric: tabular-nums;
}

.dashboard-sections {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.dashboard-section.is-editing {
  padding: 10px;
  border: 1px dashed var(--ant-primary-color, @primary-color);
  border-radius: 4px;
}

.section-edit-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 10px;
  cursor: grab;
  user-select: none;

  &:active {
    cursor: grabbing;
  }
}

.trend-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.trend-item {
  min-width: 0;
}

.dashboard-drag-ghost {
  opacity: 0.45;
}

@media (max-width: 991px) {
  .trend-grid {
    grid-template-columns: 1fr;
  }
}
</style>
