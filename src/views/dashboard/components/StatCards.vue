<template>
  <a-row :gutter="16">
    <a-col v-for="item in cards" :key="item.key" :xs="24" :sm="12" :md="6">
      <a-card :bordered="false" class="stat-card">
        <a-statistic :title="t(item.titleKey)" :value="statistics[item.key]" :loading="loading" />
      </a-card>
    </a-col>
  </a-row>
  <registration-trend :days="statistics.registrationTrend" :loading="loading" />
  <activity-trend :days="statistics.activityTrend" :loading="loading" />
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { getDashboardStatistics } from '@/api/dashboard'
import type { DashboardStatisticsVO } from '@/api/dashboard/types'
import ActivityTrend from './ActivityTrend.vue'
import RegistrationTrend from './RegistrationTrend.vue'

const { t } = useI18n()
const loading = ref(true)
const statistics = ref<DashboardStatisticsVO>({
  imageWallpaperTotal: 0,
  videoWallpaperTotal: 0,
  wallpaperToday: 0,
  userTotal: 0,
  userToday: 0,
  activityTrend: []
})

const cards = [
  { key: 'userTotal', titleKey: 'dashboard.stat.userTotal' },
  { key: 'userToday', titleKey: 'dashboard.stat.userToday' },
  { key: 'imageWallpaperTotal', titleKey: 'dashboard.stat.imageWallpaperTotal' },
  { key: 'videoWallpaperTotal', titleKey: 'dashboard.stat.videoWallpaperTotal' },
  { key: 'wallpaperToday', titleKey: 'dashboard.stat.wallpaperToday' }
] as const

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

<style scoped>
.stat-card {
  margin-bottom: 16px;
}
</style>
