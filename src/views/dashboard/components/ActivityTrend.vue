<template>
  <a-card
    :title="t('dashboard.activityTrend.title')"
    :bordered="false"
    :loading="loading"
    class="trend-card"
  >
    <div v-if="dates.length" class="chart" role="img" :aria-label="description">
      <div class="scale" aria-hidden="true">
        <span v-for="tick in ticks" :key="tick">{{ tick }}</span>
      </div>
      <div class="plot" aria-hidden="true">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
          <line v-for="y in gridLines" :key="y" x1="0" :y1="y" x2="100" :y2="y" />
          <g v-for="series in chartSeries" :key="series.clientId">
            <polyline :class="series.clientId" :points="series.line" />
            <circle
              v-for="point in series.points"
              :key="point.statDate"
              :class="series.clientId"
              :cx="point.x"
              :cy="point.y"
              r="1.5"
            >
              <title>{{ point.tooltip }}</title>
            </circle>
          </g>
        </svg>
      </div>
      <div class="dates" aria-hidden="true">
        <span v-for="date in dates" :key="date">{{ date.slice(5).replace('-', '/') }}</span>
      </div>
      <div class="legend" aria-hidden="true">
        <span><i class="web" />{{ t('dashboard.activityTrend.web') }}</span>
        <span><i class="windows" />{{ t('dashboard.activityTrend.windows') }}</span>
        <span>{{ t('dashboard.activityTrend.activeInstances') }}</span>
      </div>
    </div>
    <a-empty v-else :description="t('dashboard.activityTrend.unavailable')" />
  </a-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { DailyActivity } from '@/api/dashboard/types'

const props = defineProps<{ days?: DailyActivity[]; loading: boolean }>()
const { t } = useI18n()
const gridLines = [0, 25, 50, 75, 100]

const dates = computed(() => [...new Set((props.days ?? []).map(day => day.statDate))].sort())
const maximum = computed(() => Math.max(0, ...(props.days ?? []).map(day => day.activeInstances)))
const step = computed(() => Math.max(1, Math.ceil(maximum.value / 4)))
const ticks = computed(() => [4, 3, 2, 1, 0].map(level => level * step.value))

const chartSeries = computed(() =>
  (['breadj_web', 'breadj_windows'] as const).map(clientId => {
    const points = dates.value.map((statDate, index) => {
      const activity = (props.days ?? []).find(
        day => day.statDate === statDate && day.clientId === clientId
      )
      const activeInstances = activity?.activeInstances ?? 0
      const webActivity = (props.days ?? []).find(
        day => day.statDate === statDate && day.clientId === 'breadj_web'
      )
      const windowsActivity = (props.days ?? []).find(
        day => day.statDate === statDate && day.clientId === 'breadj_windows'
      )

      return {
        statDate,
        x: ((index + 0.5) / dates.value.length) * 100,
        y: (1 - activeInstances / ticks.value[0]) * 100,
        tooltip: t('dashboard.activityTrend.point', {
          date: statDate,
          webActive: webActivity?.activeInstances ?? 0,
          webViews: webActivity?.pageViews ?? 0,
          windowsActive: windowsActivity?.activeInstances ?? 0,
          windowsViews: windowsActivity?.pageViews ?? 0
        })
      }
    })

    return {
      clientId,
      points,
      line: points.map(point => `${point.x},${point.y}`).join(' ')
    }
  })
)

const description = computed(() =>
  dates.value
    .map(statDate => {
      const web = (props.days ?? []).find(
        day => day.statDate === statDate && day.clientId === 'breadj_web'
      )
      const windows = (props.days ?? []).find(
        day => day.statDate === statDate && day.clientId === 'breadj_windows'
      )
      return t('dashboard.activityTrend.point', {
        date: statDate,
        webActive: web?.activeInstances ?? 0,
        webViews: web?.pageViews ?? 0,
        windowsActive: windows?.activeInstances ?? 0,
        windowsViews: windows?.pageViews ?? 0
      })
    })
    .join(' · ')
)
</script>

<style scoped lang="less">
@import (reference) 'ant-design-vue/es/style/themes/default.less';

.trend-card {
  margin-bottom: 16px;
}

.chart {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  grid-template-rows: 168px auto auto;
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
    stroke-width: 2;
    vector-effect: non-scaling-stroke;
  }

  polyline.breadj_web {
    stroke: @primary-color;
  }

  circle.breadj_web {
    fill: @primary-color;
  }

  polyline.breadj_windows {
    stroke: @success-color;
  }

  circle.breadj_windows {
    fill: @success-color;
  }
}

.dates {
  display: grid;
  grid-column: 2;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  text-align: center;
}

.legend {
  display: flex;
  flex-wrap: wrap;
  grid-column: 2;
  gap: 8px 16px;

  span {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }

  i {
    width: 10px;
    height: 3px;
  }

  .web {
    background: @primary-color;
  }

  .windows {
    background: @success-color;
  }
}
</style>
