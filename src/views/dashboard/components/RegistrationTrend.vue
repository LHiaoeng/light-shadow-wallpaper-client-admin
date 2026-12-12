<template>
  <a-card
    :title="t('dashboard.registrationTrend.title')"
    :bordered="false"
    :loading="loading"
    class="trend-card"
  >
    <div v-if="points.length" class="chart" role="img" :aria-label="description">
      <div class="scale" aria-hidden="true">
        <span v-for="tick in ticks" :key="tick">{{ tick }}</span>
      </div>
      <div class="plot" aria-hidden="true">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
          <line v-for="y in gridLines" :key="y" x1="0" :y1="y" x2="100" :y2="y" />
          <polyline :points="line" />
        </svg>
        <span
          v-for="point in points"
          :key="point.registrationDate"
          class="point"
          :style="{ left: point.x + '%', top: point.y + '%' }"
          :title="point.label"
        />
      </div>
      <div class="dates" aria-hidden="true">
        <span v-for="point in points" :key="point.registrationDate">{{ point.shortDate }}</span>
      </div>
    </div>
    <a-empty v-else :description="t('dashboard.registrationTrend.unavailable')" />
  </a-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { DailyRegistration } from '@/api/dashboard/types'

const props = defineProps<{ days?: DailyRegistration[]; loading: boolean }>()
const { t } = useI18n()
const gridLines = [0, 25, 50, 75, 100]
const ticks = computed(() => {
  const maximum = Math.max(0, ...(props.days ?? []).map(day => day.userCount))
  const step = Math.max(1, Math.ceil(maximum / 4))
  return [4, 3, 2, 1, 0].map(level => level * step)
})
const points = computed(() =>
  (props.days ?? []).map((day, index, days) => ({
    registrationDate: day.registrationDate,
    shortDate: day.registrationDate.slice(5).replace('-', '/'),
    x: ((index + 0.5) / days.length) * 100,
    y: (1 - day.userCount / ticks.value[0]) * 100,
    label: t('dashboard.registrationTrend.point', {
      date: day.registrationDate,
      count: day.userCount
    })
  }))
)
const line = computed(() => points.value.map(({ x, y }) => `${x},${y}`).join(' '))
const description = computed(() => points.value.map(point => point.label).join(' · '))
</script>

<style scoped lang="less">
@import (reference) 'ant-design-vue/es/style/themes/default.less';

.trend-card {
  margin-bottom: 16px;
}

.chart {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  grid-template-rows: 168px auto;
  gap: 12px 8px;
  padding-top: 8px;
  font-size: 12px;
}

.scale {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  margin-block: -8px;
  text-align: end;
}

.plot {
  position: relative;

  svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  line {
    stroke: currentColor;
    stroke-opacity: 0.15;
    vector-effect: non-scaling-stroke;
  }

  polyline {
    fill: none;
    stroke: var(--ant-primary-color, @primary-color);
    stroke-width: 2;
    vector-effect: non-scaling-stroke;
  }
}

.point {
  position: absolute;
  width: 8px;
  height: 8px;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  background: var(--ant-primary-color, @primary-color);
}

.dates {
  display: grid;
  grid-column: 2;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  text-align: center;
}
</style>
