<template>
  <a-card
    :title="t('dashboard.activityTrend.title')"
    :bordered="false"
    :loading="loading"
    class="trend-card"
  >
    <template #extra>
      <a-space :size="8" align="center">
        <a-typography-text type="secondary">
          {{ t('dashboard.activityTrend.subtitle') }}
        </a-typography-text>
        <holder-outlined v-if="editing" class="chart-drag-handle" />
      </a-space>
    </template>
    <div v-if="dailyActivity.length" class="chart-wrap">
      <v-chart class="chart" :option="chartOption" autoresize />
    </div>
    <a-empty v-else :description="t('dashboard.activityTrend.unavailable')" />
  </a-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { HolderOutlined } from '@ant-design/icons-vue'
import { useI18n } from 'vue-i18n'
import type { DailyActivity } from '@/api/dashboard/types'
import {
  VChart,
  hexToRgba,
  useDashboardChartColors,
  type DashboardLineOption
} from './echarts'

const props = defineProps<{ days?: DailyActivity[]; loading: boolean; editing?: boolean }>()
const { t } = useI18n()
const colors = useDashboardChartColors()

const dailyActivity = computed(() => {
  const byDate = new Map<string, Partial<Record<DailyActivity['clientId'], DailyActivity>>>()
  for (const day of props.days ?? []) {
    const clients = byDate.get(day.statDate) ?? {}
    clients[day.clientId] = day
    byDate.set(day.statDate, clients)
  }
  return [...byDate]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([statDate, clients]) => ({
      statDate,
      webActive: clients.breadj_web?.activeInstances ?? 0,
      webViews: clients.breadj_web?.pageViews ?? 0,
      windowsActive: clients.breadj_windows?.activeInstances ?? 0,
      windowsViews: clients.breadj_windows?.pageViews ?? 0
    }))
})

const chartOption = computed<DashboardLineOption>(() => {
  const webColor = colors.primaryColor.value
  const windowsColor = colors.secondaryColor
  const webName = t('dashboard.activityTrend.web')
  const windowsName = t('dashboard.activityTrend.windows')
  const activeLabel = t('dashboard.activityTrend.activeInstances')
  const viewsLabel = t('dashboard.activityTrend.pageViews')

  return {
    color: [webColor, windowsColor],
    legend: {
      top: 0,
      right: 4,
      itemWidth: 12,
      itemHeight: 8,
      icon: 'roundRect',
      textStyle: {
        color: colors.axisLabelColor,
        fontSize: 12
      }
    },
    grid: {
      top: 36,
      right: 16,
      bottom: 8,
      left: 12,
      containLabel: true
    },
    tooltip: {
      trigger: 'axis',
      backgroundColor: colors.tooltipBg,
      borderColor: colors.tooltipBorder,
      borderWidth: 1,
      padding: [10, 12],
      textStyle: {
        color: colors.tooltipText,
        fontSize: 13
      },
      axisPointer: {
        type: 'line',
        lineStyle: {
          color: 'rgba(0, 0, 0, 0.2)',
          type: 'dashed'
        }
      },
      formatter: params => {
        const list = Array.isArray(params) ? params : [params]
        const first = list[0]
        const dataIndex = typeof first?.dataIndex === 'number' ? first.dataIndex : -1
        const day = dailyActivity.value[dataIndex]
        if (!day) return ''

        const rows = [
          {
            name: webName,
            color: webColor,
            active: day.webActive,
            views: day.webViews
          },
          {
            name: windowsName,
            color: windowsColor,
            active: day.windowsActive,
            views: day.windowsViews
          }
        ]

        return [
          `<div style="font-weight:600;margin-bottom:6px;font-variant-numeric:tabular-nums;">${day.statDate}</div>`,
          ...rows.map(
            row =>
              `<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:4px;font-variant-numeric:tabular-nums;">` +
              `<span style="display:inline-flex;align-items:center;gap:6px;"><i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${row.color};"></i>${row.name}</span>` +
              `<span><strong style="font-weight:600;">${row.active}</strong> ${activeLabel} · ${row.views} ${viewsLabel}</span>` +
              `</div>`
          )
        ].join('')
      }
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: dailyActivity.value.map(day => day.statDate.slice(5).replace('-', '/')),
      axisLine: {
        lineStyle: { color: colors.axisLineColor }
      },
      axisTick: { show: false },
      axisLabel: {
        color: colors.axisLabelColor,
        fontSize: 12,
        margin: 12
      }
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      splitNumber: 4,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: colors.axisLabelColor,
        fontSize: 12
      },
      splitLine: {
        lineStyle: {
          color: colors.splitLineColor,
          type: 'dashed'
        }
      }
    },
    series: [
      {
        name: webName,
        type: 'line',
        smooth: 0.3,
        showSymbol: true,
        symbol: 'circle',
        symbolSize: 6,
        data: dailyActivity.value.map(day => day.webActive),
        lineStyle: {
          width: 2.2,
          color: webColor
        },
        itemStyle: {
          color: webColor,
          borderColor: '#ffffff',
          borderWidth: 1.5
        },
        emphasis: {
          scale: 1.4
        },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: hexToRgba(webColor, 0.14) },
              { offset: 1, color: hexToRgba(webColor, 0.01) }
            ]
          }
        }
      },
      {
        name: windowsName,
        type: 'line',
        smooth: 0.3,
        showSymbol: true,
        symbol: 'circle',
        symbolSize: 6,
        data: dailyActivity.value.map(day => day.windowsActive),
        lineStyle: {
          width: 2.2,
          color: windowsColor
        },
        itemStyle: {
          color: windowsColor,
          borderColor: '#ffffff',
          borderWidth: 1.5
        },
        emphasis: {
          scale: 1.4
        },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: hexToRgba(windowsColor, 0.12) },
              { offset: 1, color: hexToRgba(windowsColor, 0.01) }
            ]
          }
        }
      }
    ]
  }
})
</script>

<style scoped lang="less">
.trend-card {
  height: 100%;
}

.chart-drag-handle {
  cursor: grab;

  &:active {
    cursor: grabbing;
  }
}

.chart-wrap {
  width: 100%;
  height: 256px;
}

.chart {
  width: 100%;
  height: 100%;
}
</style>
