<template>
  <calendar-activity-page-search
    :tag-groups="tagGroups"
    :loading="table?.loading"
    @search="search"
  />
  <pro-table
    ref="table"
    header-title="联盟日历"
    row-key="id"
    :columns="columns"
    :request="request"
    :scroll="{ x: 1864 }"
  >
    <template #toolBarRender>
      <a-space wrap>
        <a-dropdown v-if="canEdit" :disabled="syncing">
          <a-button :loading="syncing && syncingSource !== HISTORY_SOURCE">
            同步活动 <DownOutlined />
          </a-button>
          <template #overlay>
            <a-menu @click="({ key }) => sync(String(key))">
              <a-menu-item key="ALL">全部同步</a-menu-item>
              <a-menu-item v-for="(label, source) in syncSources" :key="source">{{
                label
              }}</a-menu-item>
            </a-menu>
          </template>
        </a-dropdown>
        <a-button
          v-if="canEdit"
          :loading="syncingSource === HISTORY_SOURCE"
          :disabled="syncing"
          @click="confirmHistorySync"
        >
          同步历史活动
        </a-button>
        <new-button v-if="hasPermission('lol:calendar:activity:add')" @click="modal?.open()" />
      </a-space>
    </template>
    <template #bodyCell="{ column, record }">
      <template v-if="column.key === 'title'">
        <a-tag v-if="record.pinned" color="orange">置顶</a-tag>
        <a-tag v-if="record.longTerm" color="cyan">长期</a-tag>
        <a-tag v-if="isNew(record)" color="#c89b3c">NEW</a-tag>
        <a-popover v-if="redeemSummary(record)" placement="bottomLeft">
          <template #title>
            <div class="redeem-popover-title">
              <span>活动口令码（点击可复制）</span>
              <a
                v-if="(redeemSummary(record)?.count || 0) > 1"
                class="redeem-popover-copy-all"
                @click="copyAllRedeemCodes(record)"
                >全部复制</a
              >
            </div>
          </template>
          <template #content>
            <div class="redeem-popover">
              <div
                v-for="(item, idx) in redeemSummary(record)?.items"
                :key="idx"
                class="redeem-popover-item"
              >
                <div class="redeem-popover-head">
                  <a class="redeem-popover-code" @click="copyText(item.code, '已复制口令：' + item.code)">{{
                    item.code
                  }}</a>
                  <a-tag v-if="item.badge" :color="item.badgeColor" style="margin-right: 0">{{
                    item.badge
                  }}</a-tag>
                </div>
                <div class="redeem-popover-meta">
                  {{ item.periodText }}{{ item.note ? ' · ' + item.note : '' }}
                </div>
              </div>
            </div>
          </template>
          <a-tag :color="redeemSummary(record)?.badgeColor" style="cursor: pointer">
            {{ redeemSummary(record)?.badgeLabel }}
          </a-tag>
        </a-popover>
        <a-tooltip
          v-if="record.lockedFields?.length"
          :title="'已人工锁定字段：' + lockedFieldLabels(record.lockedFields)"
        >
          <a-tag color="gold"> <LockOutlined /> {{ record.lockedFields.length }} </a-tag>
        </a-tooltip>
        <a
          v-if="isActivityLink(record.externalUrl)"
          :href="record.externalUrl"
          target="_blank"
          rel="noopener noreferrer"
          >{{ record.title }}</a
        >
        <span v-else>{{ record.title }}</span>
      </template>
      <template v-else-if="column.key === 'source'">{{
        sources[record.source || 'MANUAL'] || record.source
      }}</template>
      <template v-else-if="column.key === 'tags'">
        <tag-badge-list :tags="record.tags" />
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
        <div>{{ record.startTime }}</div>
        <div>
          {{
            record.longTerm ? '长期活动' : record.endTime ? '至 ' + record.endTime : '结束时间待定'
          }}
        </div>
      </template>
      <template v-else-if="column.key === 'progressStatus'">
        <template v-if="progressMeta(record)">
          <a-tooltip
            v-if="progressMeta(record)?.status === 'EARLY'"
            :title="earlyProgressTitle(record)"
          >
            <a-tag :color="progressMeta(record)?.color" style="margin-right: 0">
              {{ progressMeta(record)?.label }}
            </a-tag>
          </a-tooltip>
          <a-tag v-else :color="progressMeta(record)?.color" style="margin-right: 0">
            {{ progressMeta(record)?.label }}
          </a-tag>
        </template>
        <span v-else style="color: rgba(0, 0, 0, 0.25)">-</span>
      </template>
      <template v-else-if="column.key === 'status'">
        <a-badge
          :status="
            record.publishStatus === 'PUBLISHED'
              ? 'success'
              : record.publishStatus === 'DRAFT'
              ? 'processing'
              : 'default'
          "
          :text="statusLabel(record.publishStatus)"
        />
      </template>
      <operation-group v-else-if="column.key === 'operate'">
        <a-tooltip
          v-if="record.id"
          :title="'小程序路径：' + miniProgramPath(record) + '（scene: a=' + record.id + '）'"
        >
          <a @click="copyMiniProgramPath(record)">复制路径</a>
        </a-tooltip>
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
  <calendar-activity-form-modal ref="modal" :tag-groups="tagGroups" @submit-success="reload" />
</template>

<script setup lang="ts">
import ProTable, { type ProColumns, type ProTableInstanceExpose, type TableRequest } from '#/table'
import { DictText } from '@/components/Dict'
import { TagBadgeList } from '@/components/Tag'
import { NewButton, DeleteTextButton } from '@/components/Button'
import { OperationGroup } from '@/components/Operation'
import { useAuthorize } from '@/hooks/permission'
import { doRequest } from '@/utils/axios/request'
import { mergePageParam } from '@/utils/page-utils'
import { DownOutlined, LockOutlined } from '@ant-design/icons-vue'
import { Modal, message } from 'ant-design-vue'
import { h } from 'vue'
import type { TagOptionGroupVO } from '@/api/system/tag/types'
import {
  getCalendarTags,
  syncActivities,
  getActivity,
  pageActivities,
  changeStatus,
  deleteActivity
} from '@/api/lol/calendar'
import {
  LOCKABLE_FIELD_LABELS,
  sources,
  syncSources,
  statuses,
  type Activity,
  type CalendarQuery,
  type LockableField
} from '@/api/lol/calendar/types'
import {
  getActivityProgressStatus,
  isNewActivity,
  summarizeRedeemCodes
} from './activity-status'
import CalendarActivityFormModal from './CalendarActivityFormModal.vue'
import CalendarActivityPageSearch from './CalendarActivityPageSearch.vue'

defineOptions({ name: 'CalendarActivityPage' })

const { hasPermission } = useAuthorize()
const canEdit = computed(() => hasPermission('lol:calendar:activity:edit'))
const tagGroups = ref<TagOptionGroupVO[]>([])

function loadTags() {
  doRequest(getCalendarTags(), {
    onSuccess: ({ data }) => {
      tagGroups.value = data || []
    }
  })
}

const now = ref(Date.now())
let clockTimer: ReturnType<typeof setInterval> | null = null

function startClock() {
  now.value = Date.now()
  if (clockTimer !== null) return
  clockTimer = setInterval(() => {
    now.value = Date.now()
  }, 60_000)
}

function stopClock() {
  if (clockTimer === null) return
  clearInterval(clockTimer)
  clockTimer = null
}

onMounted(() => {
  loadTags()
  startClock()
})
onActivated(() => {
  loadTags()
  startClock()
})
onDeactivated(stopClock)
onUnmounted(stopClock)

const HISTORY_SOURCE = 'HISTORY'
const syncingSource = ref('')
const syncing = computed(() => !!syncingSource.value)

function confirmHistorySync() {
  if (syncing.value) return
  Modal.confirm({
    title: '确认同步历史活动',
    width: 520,
    okText: '开始同步',
    cancelText: '取消',
    content: h('div', { style: { lineHeight: '1.75' } }, [
      h('p', { style: { marginBottom: '8px' } }, '本次将按顺序一键同步以下历史活动来源（仅本次手动触发，不进入定时任务）：'),
      h('ul', { style: { paddingLeft: '18px', marginBottom: '10px' } }, [
        h('li', '心悦巅峰榜：全部历史期次'),
        h('li', '官网普通活动与商城特惠：全部已结束活动（不限时间，按列表日期全天导入，不抓取详情页）'),
        h(
          'li',
          '掌盟已结束活动：端游、云顶、手游、金铲铲四条游戏线，仅同步官方外链活动（自动跳过社区帖与视频），并为重合活动补充掌盟封面'
        )
      ]),
      h(
        'p',
        { style: { marginBottom: 0, color: 'rgba(0, 0, 0, 0.45)', fontSize: '12px' } },
        '说明：不覆盖已加字段锁的人工修改，已删除或人工下架的活动不会自动恢复。'
      )
    ]),
    onOk: () => sync(HISTORY_SOURCE)
  })
}

function sync(source: string) {
  if (syncing.value) return
  syncingSource.value = source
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
      syncingSource.value = ''
    }
  })
}

const table = ref<ProTableInstanceExpose>()
const modal = ref<InstanceType<typeof CalendarActivityFormModal>>()
let query: CalendarQuery = {}

const request: TableRequest = async (params, sorter, filter) => {
  now.value = Date.now()
  return pageActivities({ ...mergePageParam(params, sorter, filter), ...query })
}

function search(filters: CalendarQuery) {
  query = filters
  table.value?.actionRef?.reload(true)
}

function reload() {
  table.value?.actionRef?.reload()
}

function edit(id: number) {
  loadTags()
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

function isActivityLink(url?: string) {
  if (!url) return false
  try {
    const link = new URL(url)
    return (link.protocol === 'http:' || link.protocol === 'https:') && !!link.hostname
  } catch {
    return false
  }
}

function lockedFieldLabels(fields: LockableField[]): string {
  return fields.map(key => LOCKABLE_FIELD_LABELS[key] || key).join('、')
}

function progressMeta(record: Activity) {
  return getActivityProgressStatus(record, now.value)
}

function isNew(record: Activity): boolean {
  return isNewActivity(record, now.value)
}

function redeemSummary(record: Activity) {
  return summarizeRedeemCodes(record.redeemCodes, now.value)
}

function miniProgramPath(record: Activity): string {
  return `pages/calendar/index?id=${record.id}`
}

async function copyText(text: string, successTip: string) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
    } else {
      const el = document.createElement('textarea')
      el.value = text
      el.style.position = 'fixed'
      el.style.opacity = '0'
      document.body.appendChild(el)
      el.select()
      document.execCommand('copy')
      document.body.removeChild(el)
    }
    message.success(successTip)
  } catch {
    message.error('复制失败，请手动复制')
  }
}

function copyMiniProgramPath(record: Activity) {
  const path = miniProgramPath(record)
  copyText(path, '已复制小程序路径：' + path)
}

function copyAllRedeemCodes(record: Activity) {
  const summary = redeemSummary(record)
  if (!summary?.items.length) return
  const text = summary.items.map(item => item.code).join('\n')
  copyText(text, `已复制全部 ${summary.items.length} 条口令`)
}

function earlyProgressTitle(record: Activity): string {
  return `${record.earlyChannel || '抢先渠道'}抢先开启中，正式开始：${record.startTime || ''}`
}

const statusLabel = (status: keyof typeof statuses) => statuses[status]

const columns: ProColumns[] = [
  { title: '标题', key: 'title', width: 300 },
  { title: '数据来源', key: 'source', width: 150 },
  { title: '标签', key: 'tags', width: 210 },
  { title: '游戏线', key: 'gameLine', width: 154 },
  { title: '分类', key: 'category', width: 120 },
  { title: '活动时间（北京时间）', key: 'time', width: 210 },
  { title: '活动状态', key: 'progressStatus', width: 100 },
  { title: '发布状态', key: 'status', width: 100 },
  { title: '排序权重', dataIndex: 'sortOrder', width: 100 },
  { title: '更新时间', dataIndex: 'updateTime', width: 180 },
  { title: '操作', key: 'operate', fixed: 'right', width: 240 }
]
</script>

<style scoped lang="less">
.redeem-popover-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.redeem-popover-copy-all {
  font-weight: 400;
  font-size: 12px;
  white-space: nowrap;
}

.redeem-popover {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 240px;
  max-width: 340px;
}

.redeem-popover-item {
  padding-bottom: 8px;
  border-bottom: 1px solid #f0f0f0;
}

.redeem-popover-item:last-child {
  padding-bottom: 0;
  border-bottom: none;
}

.redeem-popover-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.redeem-popover-code {
  font-weight: 600;
  font-size: 14px;
}

.redeem-popover-meta {
  margin-top: 2px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.55);
}
</style>
