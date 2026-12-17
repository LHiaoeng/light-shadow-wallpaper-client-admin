import { computed } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
import type { ComposeOption } from 'echarts/core'
import type { LineSeriesOption } from 'echarts/charts'
import type {
  GridComponentOption,
  LegendComponentOption,
  TooltipComponentOption
} from 'echarts/components'
import VChart from 'vue-echarts'
import { useSettingStore } from '@/stores/setting-store'
import { genStringToTheme } from '#/layout/utils/utils'

use([CanvasRenderer, LineChart, GridComponent, TooltipComponent, LegendComponent])

export type DashboardLineOption = ComposeOption<
  LineSeriesOption | GridComponentOption | TooltipComponentOption | LegendComponentOption
>

export { VChart }

export function hexToRgba(hex: string, alpha: number): string {
  const normalized = hex.replace('#', '').trim()
  if (normalized.length !== 3 && normalized.length !== 6) {
    return `rgba(214, 105, 18, ${alpha})`
  }
  const full =
    normalized.length === 3
      ? normalized
          .split('')
          .map(char => char + char)
          .join('')
      : normalized
  const value = Number.parseInt(full, 16)
  if (Number.isNaN(value)) {
    return `rgba(214, 105, 18, ${alpha})`
  }
  const r = (value >> 16) & 255
  const g = (value >> 8) & 255
  const b = value & 255
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function useDashboardChartColors() {
  const settingStore = useSettingStore()
  const primaryColor = computed(
    () => genStringToTheme(settingStore.setting.primaryColor) || '#D66912'
  )

  return {
    primaryColor,
    secondaryColor: '#2E8B57',
    axisLabelColor: 'rgba(0, 0, 0, 0.45)',
    axisLineColor: 'rgba(0, 0, 0, 0.1)',
    splitLineColor: 'rgba(0, 0, 0, 0.06)',
    tooltipBg: '#ffffff',
    tooltipBorder: 'rgba(0, 0, 0, 0.08)',
    tooltipText: 'rgba(0, 0, 0, 0.85)'
  }
}
