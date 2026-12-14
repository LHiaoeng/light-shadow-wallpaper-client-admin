<template>
  <calendar-activity-page-search :loading="table?.loading" @search="search" />
  <pro-table
    ref="table"
    header-title="联盟日历"
    row-key="id"
    :columns="columns"
    :request="request"
    :scroll="{ x: 1620 }"
  >
    <template #toolBarRender>
      <a-dropdown v-if="hasPermission('lol:calendar:activity:edit')" :disabled="syncing">
        <a-button :loading="syncing">同步活动 ▾</a-button>
        <template #overlay>
          <a-menu @click="({ key }) => sync(String(key))">
            <a-menu-item key="ALL">全部同步</a-menu-item>
            <a-menu-item v-for="(label, source) in sources" :key="source">{{ label }}</a-menu-item>
          </a-menu>
        </template>
      </a-dropdown>
      <new-button v-if="hasPermission('lol:calendar:activity:add')" @click="modal?.open()" />
    </template>
    <template #bodyCell="{ column, record }">
      <template v-if="column.key === 'title'">
        <a-tag v-if="record.pinned" color="orange">置顶</a-tag>
        <a-tag v-if="record.longTerm" color="cyan">长期</a-tag>
        <a-tag v-if="record.redeemCodes?.length">口令×{{ record.redeemCodes.length }}</a-tag>
        {{ record.title }}
      </template>
      <template v-else-if="column.key === 'source'">{{
        sources[record.source] || '人工录入'
      }}</template>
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
import { Modal } from 'ant-design-vue'
import { h } from 'vue'
import {
  syncActivities,
  getActivity,
  pageActivities,
  changeStatus,
  deleteActivity
} from '@/api/lol/calendar'
import { statuses, type CalendarQuery } from '@/api/lol/calendar/types'
import CalendarActivityFormModal from './CalendarActivityFormModal.vue'
import CalendarActivityPageSearch from './CalendarActivityPageSearch.vue'
defineOptions({ name: 'CalendarActivityPage' })
const { hasPermission } = useAuthorize()
const sources: Record<string, string> = {
  LOL_ACTIVITY_CENTER: '端游活动中心',
  TFT_ACTIVITY_CENTER: '云顶活动中心',
  LOL_SUMMONING_CENTER: '端游召唤中心',
  TFT_SUMMONING_CENTER: '云顶召唤中心',
  XINYUE_GALA: '心悦巅峰盛典',
  XINYUE_HISTORY: '心悦巅峰榜（历史补录）',
  LOL_WEBSITE: '官网活动中心'
}
const syncing = ref(false)
function sync(source: string) {
  if (syncing.value) return
  syncing.value = true
  doRequest(syncActivities(source), {
    onSuccess: ({ data }) => {
      reload()
      const lines = data.map(row =>
        [
          row.name +
            '：新增 ' +
            row.created +
            '，更新 ' +
            row.updated +
            '，跳过 ' +
            row.skipped +
            '，失败 ' +
            row.failed,
          ...row.messages
        ].join('\n')
      )
      Modal.info({
        title: data.some(row => row.failed) ? '同步完成，部分失败' : '同步完成',
        content: h(
          'div',
          { style: { whiteSpace: 'pre-wrap', maxHeight: '60vh', overflow: 'auto' } },
          lines.join('\n\n')
        )
      })
    },
    onFinally: () => {
      syncing.value = false
    }
  })
}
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
  { title: '数据来源', key: 'source', width: 150 },
  { title: '游戏线', key: 'gameLine', width: 154 },
  { title: '分类', key: 'category', width: 120 },
  { title: '活动时间（北京时间）', key: 'time', width: 330 },
  { title: '发布状态', key: 'status', width: 100 },
  { title: '排序权重', dataIndex: 'sortOrder', width: 100 },
  { title: '更新时间', dataIndex: 'updateTime', width: 180 },
  { title: '操作', key: 'operate', fixed: 'right', width: 180 }
]
</script>
