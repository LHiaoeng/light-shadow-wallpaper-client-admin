<template>
  <a-card :bordered="false" style="margin-bottom: 16px" :body-style="{ paddingBottom: 0 }">
    <a-form :model="filters" :label-col="{ flex: '84px' }" @finish="search">
      <a-row :gutter="16">
        <a-col v-bind="field">
          <a-form-item label="标题">
            <a-input v-model:value="filters.title" allow-clear placeholder="输入活动标题" />
          </a-form-item>
        </a-col>
        <a-col v-bind="field">
          <a-form-item label="游戏线">
            <dict-select
              v-model:value="filters.gameLine"
              dict-code="lol_calendar_game_line"
              placeholder="全部游戏线"
              allow-clear
            />
          </a-form-item>
        </a-col>
        <a-col v-bind="field">
          <a-form-item label="分类">
            <dict-select
              v-model:value="filters.category"
              dict-code="lol_calendar_category"
              placeholder="全部分类"
              allow-clear
            />
          </a-form-item>
        </a-col>
        <a-col v-bind="field">
          <a-form-item label="数据来源">
            <a-select v-model:value="filters.source" allow-clear placeholder="全部来源">
              <a-select-option v-for="(name, key) in sources" :key="key" :value="key">{{
                name
              }}</a-select-option>
            </a-select>
          </a-form-item>
        </a-col>
        <a-col v-bind="field">
          <a-form-item label="标签">
            <tag-group-select
              v-model:value="selectedTagIds"
              :groups="tagGroups"
              mode="filter"
              placeholder="按标签筛选（任一命中）"
              @change="onTagsChange"
            />
          </a-form-item>
        </a-col>
        <a-col v-bind="field">
          <a-form-item label="发布状态">
            <a-select v-model:value="filters.publishStatus" allow-clear placeholder="全部状态">
              <a-select-option v-for="(name, key) in statuses" :key="key" :value="key">{{
                name
              }}</a-select-option>
            </a-select>
          </a-form-item>
        </a-col>
        <a-col :xs="24" :lg="14" :xl="12" :xxl="7">
          <a-form-item label="活动时间">
            <a-range-picker v-model:value="dates" value-format="YYYY-MM-DD" style="width: 100%" />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :lg="10" :xl="12" :xxl="5" class="actions">
          <search-actions :loading="loading" @search="search" @reset="reset">
            <a-checkbox v-model:checked="untagged" @change="onUntaggedChange">仅无标签</a-checkbox>
          </search-actions>
        </a-col>
      </a-row>
    </a-form>
  </a-card>
</template>

<script setup lang="ts">
import { DictSelect } from '@/components/Dict'
import { TagGroupSelect } from '@/components/Tag'
import type { TagOptionGroupVO } from '@/api/system/tag/types'
import { sources, statuses, type CalendarQuery } from '@/api/lol/calendar/types'

defineProps<{ loading?: boolean; tagGroups: TagOptionGroupVO[] }>()

const field = { xs: 24, md: 12, xl: 8, xxl: 6 }
const emit = defineEmits<{ (e: 'search', params: CalendarQuery): void }>()

const filters = ref<CalendarQuery>({})
const selectedTagIds = ref<number[]>([])
const untagged = ref(false)
const dates = ref<[string, string]>()

function onTagsChange(ids: number[]) {
  if (ids.length > 0 && untagged.value) {
    untagged.value = false
  }
}

function onUntaggedChange() {
  if (untagged.value && selectedTagIds.value.length > 0) {
    selectedTagIds.value = []
  }
}

function search() {
  emit('search', {
    ...filters.value,
    tagIds: !untagged.value && selectedTagIds.value.length ? [...selectedTagIds.value] : undefined,
    untagged: untagged.value || undefined,
    startDate: dates.value?.[0],
    endDate: dates.value?.[1]
  })
}

function reset() {
  filters.value = {}
  selectedTagIds.value = []
  untagged.value = false
  dates.value = undefined
  search()
}
</script>

<style scoped>
.actions {
  margin-left: auto;
  text-align: right;
}
</style>
