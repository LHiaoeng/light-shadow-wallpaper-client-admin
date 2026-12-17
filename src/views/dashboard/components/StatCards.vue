<template>
  <vue-draggable
    :model-value="orderedCards"
    tag="section"
    :aria-label="t('dashboard.title')"
    :disabled="!editing"
    :animation="200"
    ghost-class="stat-drag-ghost"
    class="stat-grid"
    @update:model-value="handleReorder"
  >
    <a-card
      v-for="item in orderedCards"
      :key="item.key"
      :bordered="false"
      class="stat-card"
      :class="{ 'is-editing': editing }"
    >
      <a-statistic
        :value="statistics[item.key]"
        :loading="loading"
        :value-style="{ fontVariantNumeric: 'tabular-nums', fontWeight: 600 }"
      >
        <template #title>
          <span class="stat-title">
            <span class="stat-title-left">
              <holder-outlined v-if="editing" class="stat-drag-handle" />
              <span>{{ t(item.titleKey) }}</span>
            </span>
            <component :is="item.icon" class="stat-icon" />
          </span>
        </template>
      </a-statistic>
    </a-card>
  </vue-draggable>
</template>

<script setup lang="ts">
import { computed, type Component } from 'vue'
import {
  HolderOutlined,
  PictureOutlined,
  PlusCircleOutlined,
  TeamOutlined,
  UserAddOutlined,
  VideoCameraOutlined
} from '@ant-design/icons-vue'
import { VueDraggable } from 'vue-draggable-plus'
import { useI18n } from 'vue-i18n'
import type { DashboardStatisticsVO } from '@/api/dashboard/types'
import { DEFAULT_STAT_ORDER, type DashboardStatKey } from '../useDashboardLayout'

interface StatCardItem {
  key: DashboardStatKey
  titleKey: string
  icon: Component
}

const props = withDefaults(
  defineProps<{
    statistics: DashboardStatisticsVO
    loading: boolean
    editing?: boolean
    order?: DashboardStatKey[]
  }>(),
  {
    editing: false,
    order: () => [...DEFAULT_STAT_ORDER]
  }
)

const emit = defineEmits<{
  'update:order': [order: DashboardStatKey[]]
}>()

const { t } = useI18n()

const cardsByKey: Record<DashboardStatKey, StatCardItem> = {
  userTotal: { key: 'userTotal', titleKey: 'dashboard.stat.userTotal', icon: TeamOutlined },
  userToday: { key: 'userToday', titleKey: 'dashboard.stat.userToday', icon: UserAddOutlined },
  imageWallpaperTotal: {
    key: 'imageWallpaperTotal',
    titleKey: 'dashboard.stat.imageWallpaperTotal',
    icon: PictureOutlined
  },
  videoWallpaperTotal: {
    key: 'videoWallpaperTotal',
    titleKey: 'dashboard.stat.videoWallpaperTotal',
    icon: VideoCameraOutlined
  },
  wallpaperToday: {
    key: 'wallpaperToday',
    titleKey: 'dashboard.stat.wallpaperToday',
    icon: PlusCircleOutlined
  }
}

const orderedCards = computed<StatCardItem[]>(() =>
  props.order
    .map(key => cardsByKey[key])
    .filter((item): item is StatCardItem => Boolean(item))
)

const handleReorder = (items: StatCardItem[]) => {
  emit(
    'update:order',
    items.map(item => item.key)
  )
}
</script>

<style scoped lang="less">
@import (reference) 'ant-design-vue/es/style/themes/default.less';

.stat-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 16px;
}

.stat-card {
  height: 100%;

  &.is-editing {
    cursor: grab;
    user-select: none;

    &:active {
      cursor: grabbing;
    }
  }
}

.stat-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.stat-title-left {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.stat-drag-handle {
  flex-shrink: 0;
  color: rgba(0, 0, 0, 0.35);
}

.stat-icon {
  font-size: 16px;
  color: var(--ant-primary-color, @primary-color);
  opacity: 0.85;
}

.stat-drag-ghost {
  opacity: 0.45;
}

@media (max-width: 1199px) {
  .stat-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 767px) {
  .stat-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 479px) {
  .stat-grid {
    grid-template-columns: 1fr;
  }
}
</style>
