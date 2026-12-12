<template>
  <calendar-activity-page-search :loading="table?.loading" @search="search" />
  <pro-table
    ref="table"
    header-title="联盟日历"
    row-key="id"
    :columns="columns"
    :request="request"
    :scroll="{ x: 1420 }"
  >
    <template #toolBarRender>
      <new-button v-if="hasPermission('lol:calendar:activity:add')" @click="modal?.open()" />
    </template>
    <template #bodyCell="{ column, record }">
      <template v-if="column.key === 'title'">
        <a-tag v-if="record.pinned" color="orange">置顶</a-tag>
        <a-tag v-if="record.longTerm" color="cyan">长期</a-tag>
        <a-tag v-if="record.redeemCodes?.length">口令×{{ record.redeemCodes.length }}</a-tag>
        {{ record.title }}
      </template>
      <dict-text
        v-else-if="column.key === 'gameLine'"
        dict-code="lol_calendar_game_line"
        :value="record.gameLine"
      />
      <dict-text
        v-else-if="column.key === 'category'"
        dict-code="lol_calendar_category"
        :value="record.category"
      />
      <template v-else-if="column.key === 'time'">
        <div v-if="record.earlyStartTime">
          <a-tag color="blue">{{ record.earlyChannel }}提前 {{ record.earlyStartTime }}</a-tag>
        </div>
        {{ record.startTime }} 至
        {{ record.longTerm ? '长期有效' : record.endTime || '结束时间待定' }}
      </template>
      <template v-else-if="column.key === 'status'">
        {{ statusLabel(record.publishStatus) }}
      </template>
      <operation-group v-else-if="column.key === 'operate'">
        <template v-if="hasPermission('lol:calendar:activity:edit')">
          <a @click="edit(record.id)">编辑</a>
          <a-popconfirm
            :title="'确认' + operation(record.publishStatus).label + '活动？'"
            @confirm="toggle(record.id, record.publishStatus)"
          >
            <a>{{ operation(record.publishStatus).label }}</a>
          </a-popconfirm>
        </template>
        <delete-text-button
          v-if="hasPermission('lol:calendar:activity:del')"
          @confirm="remove(record.id)"
        />
      </operation-group>
    </template>
  </pro-table>
  <calendar-activity-form-modal ref="modal" @submit-success="reload" />
</template>
<script setup lang="ts">
import ProTable, { type ProColumns, type ProTableInstanceExpose, type TableRequest } from '#/table'
import { DictText } from '@/components/Dict'
import { NewButton, DeleteTextButton } from '@/components/Button'
import { OperationGroup } from '@/components/Operation'
import { useAuthorize } from '@/hooks/permission'
import { doRequest } from '@/utils/axios/request'
import { mergePageParam } from '@/utils/page-utils'
import { getActivity, pageActivities, changeStatus, deleteActivity } from '@/api/lol/calendar'
import { statuses, type CalendarQuery } from '@/api/lol/calendar/types'
import CalendarActivityFormModal from './CalendarActivityFormModal.vue'
import CalendarActivityPageSearch from './CalendarActivityPageSearch.vue'
defineOptions({ name: 'CalendarActivityPage' })
const { hasPermission } = useAuthorize()
const table = ref<ProTableInstanceExpose>()
const modal = ref<InstanceType<typeof CalendarActivityFormModal>>()
let query: CalendarQuery = {}
const request: TableRequest = async (params, sorter, filter) =>
  pageActivities({ ...mergePageParam(params, sorter, filter), ...query })
function search(filters: CalendarQuery) {
  query = filters
  table.value?.actionRef?.reload(true)
}
function reload() {
  table.value?.actionRef?.reload()
}
function edit(id: number) {
  doRequest(getActivity(id), { onSuccess: res => modal.value?.open(res.data) })
}
function operation(status: string) {
  return status === 'PUBLISHED'
    ? { label: '下架', action: 'offline' as const }
    : { label: '发布', action: 'publish' as const }
}
function toggle(id: number, status: string) {
  doRequest(changeStatus(id, operation(status).action), { onSuccess: reload })
}
function remove(id: number) {
  doRequest(deleteActivity(id), { onSuccess: reload })
}
const statusLabel = (status: keyof typeof statuses) => statuses[status]
const columns: ProColumns[] = [
  { title: '标题', key: 'title', width: 260 },
  { title: '游戏线', key: 'gameLine', width: 154 },
  { title: '分类', key: 'category', width: 120 },
  { title: '活动时间（北京时间）', key: 'time', width: 330 },
  { title: '发布状态', key: 'status', width: 100 },
  { title: '排序权重', dataIndex: 'sortOrder', width: 100 },
  { title: '更新时间', dataIndex: 'updateTime', width: 180 },
  { title: '操作', key: 'operate', fixed: 'right', width: 180 }
]
</script>
