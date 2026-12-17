<template>
  <a-card
    :title="t('dashboard.registrationTrend.title')"
    :bordered="false"
    :loading="loading"
    class="trend-card"
  >
    <template #extra>
      <a-space :size="8" align="center">
        <a-typography-text type="secondary">
          {{ t('dashboard.registrationTrend.subtitle') }}
        </a-typography-text>
        <holder-outlined v-if="editing" class="chart-drag-handle" />
      </a-space>
    </template>
    <div v-if="sortedDays.length" class="chart-wrap">
      <v-chart class="chart" :option="chartOption" autoresize />
    </div>
    <a-empty v-else :description="t('dashboard.registrationTrend.unavailable')" />
  </a-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { HolderOutlined } from '@ant-design/icons-vue'
import { useI18n } from 'vue-i18n'
import type { DailyRegistration } from '@/api/dashboard/types'
import {
  VChart,
  hexToRgba,
  useDashboardChartColors,
  type DashboardLineOption
} from './echarts'

const props = defineProps<{ days?: DailyRegistration[]; loading: boolean; editing?: boolean }>()
const { t } = useI18n()
const colors = useDashboardChartColors()

const sortedDays = computed(() =>
  [...(props.days ?? [])].sort((a, b) => a.registrationDate.localeCompare(b.registrationDate))
)

const chartOption = computed<DashboardLineOption>(() => {
  const primary = colors.primaryColor.value
  const seriesName = t('dashboard.registrationTrend.series')
  const unit = t('dashboard.registrationTrend.unit')

  return {
    color: [primary],
    grid: {
      top: 20,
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
          color: hexToRgba(primary, 0.35),
          type: 'dashed'
        }
      },
      formatter: params => {
        const list = Array.isArray(params) ? params : [params]
        const first = list[0]
        const dataIndex = typeof first?.dataIndex === 'number' ? first.dataIndex : -1
        const day = sortedDays.value[dataIndex]
        if (!day) return ''
        const valueText = unit ? `${day.userCount} ${unit}` : `${day.userCount}`
        return [
          `<div style="font-weight:600;margin-bottom:6px;font-variant-numeric:tabular-nums;">${day.registrationDate}</div>`,
          `<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;font-variant-numeric:tabular-nums;">`,
          `<span style="display:inline-flex;align-items:center;gap:6px;"><i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${primary};"></i>${seriesName}</span>`,
          `<strong style="font-weight:600;">${valueText}</strong>`,
          `</div>`
        ].join('')
      }
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: sortedDays.value.map(day => day.registrationDate.slice(5).replace('-', '/')),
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
        name: seriesName,
        type: 'line',
        smooth: 0.3,
        showSymbol: true,
        symbol: 'circle',
        symbolSize: 6,
        data: sortedDays.value.map(day => day.userCount),
        lineStyle: {
          width: 2.2,
          color: primary
        },
        itemStyle: {
          color: primary,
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
              { offset: 0, color: hexToRgba(primary, 0.2) },
              { offset: 1, color: hexToRgba(primary, 0.01) }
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
