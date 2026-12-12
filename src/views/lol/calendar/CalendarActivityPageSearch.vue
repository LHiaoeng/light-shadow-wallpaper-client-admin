<template>
  <a-card :bordered="false" style="margin-bottom: 16px">
    <a-form layout="inline" :model="filters" @finish="search">
      <a-form-item label="标题"><a-input v-model:value="filters.title" allow-clear /></a-form-item>
      <a-form-item label="游戏线">
        <dict-select
          v-model:value="filters.gameLine"
          dict-code="lol_calendar_game_line"
          allow-clear
          style="width: 168px"
        />
      </a-form-item>
      <a-form-item label="分类">
        <dict-select
          v-model:value="filters.category"
          dict-code="lol_calendar_category"
          allow-clear
          style="width: 150px"
        />
      </a-form-item>
      <a-form-item label="发布状态">
        <a-select v-model:value="filters.publishStatus" allow-clear style="width: 120px">
          <a-select-option v-for="(name, key) in statuses" :key="key" :value="key">
            {{ name }}
          </a-select-option>
        </a-select>
      </a-form-item>
      <a-form-item label="活动时间">
        <a-range-picker v-model:value="dates" value-format="YYYY-MM-DD" />
      </a-form-item>
      <search-actions :loading="loading" @search="search" @reset="reset" />
    </a-form>
  </a-card>
</template>
<script setup lang="ts">
import { DictSelect } from '@/components/Dict'
import { statuses, type CalendarQuery } from '@/api/lol/calendar/types'
defineProps<{ loading?: boolean }>()
const emit = defineEmits<{ (e: 'search', params: CalendarQuery): void }>()
const filters = ref<CalendarQuery>({})
const dates = ref<[string, string]>()
function search() {
  emit('search', { ...filters.value, startDate: dates.value?.[0], endDate: dates.value?.[1] })
}
function reset() {
  filters.value = {}
  dates.value = undefined
  search()
}
</script>
<style scoped>
.ant-form-item {
  margin-block: 6px;
}
</style>
