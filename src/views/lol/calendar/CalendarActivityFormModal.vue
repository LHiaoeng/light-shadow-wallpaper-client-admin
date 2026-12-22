<template>
  <a-modal
    :visible="visible"
    :width="860"
    :title="model.id ? '编辑联盟活动' : '新增联盟活动'"
    :mask-closable="false"
    :closable="!submitLoading"
    :keyboard="!submitLoading"
    destroy-on-close
    @cancel="closeModal"
  >
    <a-alert
      v-if="isSyncedActivity && activeLockedFields.length"
      type="warning"
      show-icon
      style="margin-bottom: 12px"
      message="标有「已锁定」的字段已由人工修改，后续官方同步不会覆盖；点击「解锁」可即时回显最近官方快照并恢复同步（保存后生效）。"
    />
    <a-form layout="vertical" :model="model">
      <a-divider orientation="left">基础与时间 · 北京时间</a-divider>
      <a-row :gutter="16">
        <a-col :span="12">
          <a-form-item v-bind="validateInfos.title">
            <template #label>
              <span class="field-label-bar">
                <span>标题</span>
                <template v-if="isFieldLocked('title')">
                  <a-tag color="gold" class="lock-tag"><LockOutlined /> 已锁定</a-tag>
                  <a-tooltip title="点击还原为最近官方快照值，保存后恢复同步">
                    <a class="unlock-link" @click="unlockField('title')">解锁</a>
                  </a-tooltip>
                </template>
                <template v-else-if="isFieldPendingUnlock('title')">
                  <a-tag color="blue" class="lock-tag">待解锁（已还原官方值）</a-tag>
                  <a class="unlock-link" @click="revertUnlock('title')">撤销</a>
                </template>
              </span>
            </template>
            <a-input
              v-model:value="model.title"
              :maxlength="128"
              show-count
              @change="onManualEdit('title')"
            />
          </a-form-item>
        </a-col>
        <a-col :span="6">
          <a-form-item label="游戏线" v-bind="validateInfos.gameLine">
            <dict-select v-model:value="model.gameLine" dict-code="lol_calendar_game_line" />
          </a-form-item>
        </a-col>
        <a-col :span="6">
          <a-form-item label="主分类" v-bind="validateInfos.category">
            <dict-select v-model:value="model.category" dict-code="lol_calendar_category" />
          </a-form-item>
        </a-col>
        <a-col :span="24">
          <a-form-item label="活动标签">
            <tag-group-select
              v-model:value="model.tagIds"
              :groups="tagGroups"
              mode="bind"
              placeholder="选择标签（可跨分组多选）"
              show-manage-link
            />
          </a-form-item>
        </a-col>
        <a-col :span="6">
          <a-form-item label="长期有效"><a-switch v-model:checked="model.longTerm" /></a-form-item>
        </a-col>
        <a-col :span="6">
          <a-form-item>
            <template #label>
              <span class="field-label-bar">
                <span>全天</span>
                <template v-if="isFieldLocked('allDay')">
                  <a-tag color="gold" class="lock-tag"><LockOutlined /> 已锁定</a-tag>
                  <a class="unlock-link" @click="unlockField('allDay')">解锁</a>
                </template>
                <template v-else-if="isFieldPendingUnlock('allDay')">
                  <a-tag color="blue" class="lock-tag">待解锁</a-tag>
                  <a class="unlock-link" @click="revertUnlock('allDay')">撤销</a>
                </template>
              </span>
            </template>
            <a-switch v-model:checked="model.allDay" @change="onAllDayChange" />
          </a-form-item>
        </a-col>
        <a-col :span="6">
          <a-form-item label="置顶"><a-switch v-model:checked="model.pinned" /></a-form-item>
        </a-col>
        <a-col :span="6">
          <a-form-item v-bind="validateInfos.sortOrder">
            <template #label>
              <span class="field-label-bar">
                <span>排序权重</span>
                <template v-if="isFieldLocked('sortOrder')">
                  <a-tag color="gold" class="lock-tag"><LockOutlined /> 已锁定</a-tag>
                  <a class="unlock-link" @click="unlockField('sortOrder')">解锁</a>
                </template>
                <template v-else-if="isFieldPendingUnlock('sortOrder')">
                  <a-tag color="blue" class="lock-tag">待解锁</a-tag>
                  <a class="unlock-link" @click="revertUnlock('sortOrder')">撤销</a>
                </template>
              </span>
            </template>
            <a-input-number
              v-model:value="model.sortOrder"
              :precision="0"
              @change="onManualEdit('sortOrder')"
            />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item v-bind="validateInfos.startTime">
            <template #label>
              <span class="field-label-bar">
                <span>开始时间</span>
                <template v-if="isFieldLocked('startTime')">
                  <a-tag color="gold" class="lock-tag"><LockOutlined /> 已锁定</a-tag>
                  <a-tooltip title="点击还原为最近官方快照值，保存后恢复同步">
                    <a class="unlock-link" @click="unlockField('startTime')">解锁</a>
                  </a-tooltip>
                </template>
                <template v-else-if="isFieldPendingUnlock('startTime')">
                  <a-tag color="blue" class="lock-tag">待解锁（已还原官方值）</a-tag>
                  <a class="unlock-link" @click="revertUnlock('startTime')">撤销</a>
                </template>
              </span>
            </template>
            <a-date-picker
              :key="dateFormat"
              v-model:value="model.startTime"
              :format="dateFormat"
              :value-format="dateFormat"
              :show-time="!model.allDay"
              @change="onManualEdit('startTime')"
            />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item>
            <template #label>
              <span class="field-label-bar">
                <span>结束时间（可留空待定）</span>
                <template v-if="isFieldLocked('endTime')">
                  <a-tag color="gold" class="lock-tag"><LockOutlined /> 已锁定</a-tag>
                  <a-tooltip title="点击还原为最近官方快照值，保存后恢复同步">
                    <a class="unlock-link" @click="unlockField('endTime')">解锁</a>
                  </a-tooltip>
                </template>
                <template v-else-if="isFieldPendingUnlock('endTime')">
                  <a-tag color="blue" class="lock-tag">待解锁（已还原官方值）</a-tag>
                  <a class="unlock-link" @click="revertUnlock('endTime')">撤销</a>
                </template>
              </span>
            </template>
            <a-date-picker
              :key="dateFormat"
              v-model:value="model.endTime"
              :format="dateFormat"
              :value-format="dateFormat"
              :show-time="!model.allDay"
              :disabled="model.longTerm"
              @change="onManualEdit('endTime')"
            />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="抢先开启">
            <a-date-picker
              v-model:value="model.earlyStartTime"
              show-time
              value-format="YYYY-MM-DD HH:mm:ss"
            />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="抢先渠道">
            <a-input
              v-model:value="model.earlyChannel"
              :maxlength="32"
              placeholder="掌盟"
              :disabled="!model.earlyStartTime"
            />
          </a-form-item>
        </a-col>
      </a-row>
      <a-divider orientation="left">展示内容</a-divider>
      <a-form-item>
        <template #label>
          <span class="field-label-bar">
            <span>封面图</span>
            <template v-if="isFieldLocked('coverUrl')">
              <a-tag color="gold" class="lock-tag"><LockOutlined /> 已锁定</a-tag>
              <a-tooltip title="点击还原为最近官方快照值，保存后恢复同步">
                <a class="unlock-link" @click="unlockField('coverUrl')">解锁</a>
              </a-tooltip>
            </template>
            <template v-else-if="isFieldPendingUnlock('coverUrl')">
              <a-tag color="blue" class="lock-tag">待解锁（已还原官方值）</a-tag>
              <a class="unlock-link" @click="revertUnlock('coverUrl')">撤销</a>
            </template>
          </span>
        </template>
        <wallpaper-resource-upload
          v-if="hasPermission('wallpaper:wallpaper:upload')"
          v-model:value="model.coverUrl"
          upload-directory="lol/calendar"
          preview-type="image"
          accept="image/*"
          @update:value="onManualEdit('coverUrl')"
        />
        <template v-else>
          <a-input
            v-model:value="model.coverUrl"
            :maxlength="512"
            placeholder="请输入封面链接（上传需要壁纸上传权限）"
            allow-clear
            @change="onManualEdit('coverUrl')"
          />
          <a-image v-if="model.coverUrl" :src="model.coverUrl" :width="320" />
        </template>
      </a-form-item>
      <a-row :gutter="16">
        <a-col :span="14">
          <a-form-item>
            <template #label>
              <span class="field-label-bar">
                <span>活动链接</span>
                <template v-if="isFieldLocked('externalUrl')">
                  <a-tag color="gold" class="lock-tag"><LockOutlined /> 已锁定</a-tag>
                  <a-tooltip title="点击还原为最近官方快照值，保存后恢复同步">
                    <a class="unlock-link" @click="unlockField('externalUrl')">解锁</a>
                  </a-tooltip>
                </template>
                <template v-else-if="isFieldPendingUnlock('externalUrl')">
                  <a-tag color="blue" class="lock-tag">待解锁（已还原官方值）</a-tag>
                  <a class="unlock-link" @click="revertUnlock('externalUrl')">撤销</a>
                </template>
              </span>
            </template>
            <a-input
              v-model:value="model.externalUrl"
              :maxlength="512"
              allow-clear
              placeholder="https://"
              @change="onManualEdit('externalUrl')"
            />
          </a-form-item>
        </a-col>
        <a-col :span="10">
          <a-form-item label="小程序站内跳转">
            <a-select
              v-model:value="model.internalRoute"
              allow-clear
              placeholder="留空表示不跳转站内页"
              :options="internalRoutes"
            />
          </a-form-item>
        </a-col>
      </a-row>
      <a-form-item label="摘要">
        <a-textarea v-model:value="model.summary" :maxlength="255" show-count />
      </a-form-item>
      <a-form-item label="活动详情">
        <a-textarea v-model:value="model.content" :rows="4" placeholder="纯文本，支持换行" />
      </a-form-item>
      <a-divider orientation="left">活动口令码</a-divider>
      <a-row v-for="(row, i) in model.redeemCodes" :key="row.key" :gutter="8" class="code">
        <a-col :span="9">
          <a-range-picker
            v-model:value="row.dateRange"
            value-format="YYYY-MM-DD"
            :allow-empty="[true, true]"
            :placeholder="['开始/发放日(可空)', '截止日(可空)']"
          />
        </a-col>
        <a-col :span="7"><a-input v-model:value="row.code" placeholder="口令码（必填）" /></a-col>
        <a-col :span="6"><a-input v-model:value="row.note" placeholder="备注（选填）" /></a-col>
        <a-col :span="2">
          <a-button type="link" danger @click="model.redeemCodes.splice(i, 1)">删除</a-button>
        </a-col>
      </a-row>
      <a-button block type="dashed" @click="addCode">+ 添加口令码</a-button>
    </a-form>
    <template #footer>
      <a-button :disabled="submitLoading" @click="closeModal">取消</a-button>
      <a-button
        v-if="model.publishStatus !== 'PUBLISHED'"
        :disabled="submitLoading"
        @click="save(false)"
      >
        {{ model.id ? '仅保存' : '仅保存草稿' }}
      </a-button>
      <a-button type="primary" :loading="submitLoading" @click="save(true)">
        {{ model.publishStatus === 'PUBLISHED' ? '保存修改' : '保存并发布' }}
      </a-button>
    </template>
  </a-modal>
</template>

<script setup lang="ts">
import { message } from 'ant-design-vue'
import { LockOutlined } from '@ant-design/icons-vue'
import { DictSelect } from '@/components/Dict'
import { TagGroupSelect } from '@/components/Tag'
import type { TagOptionGroupVO } from '@/api/system/tag/types'
import WallpaperResourceUpload from '@/views/wallpaper/wallpaper/WallpaperResourceUpload.vue'
import { createActivity, editActivity } from '@/api/lol/calendar'
import {
  internalRoutes,
  type Activity,
  type LockableField,
  type OfficialFieldValues
} from '@/api/lol/calendar/types'
import { FormAction, useAdminForm, useFormAction } from '@/hooks/form'
import { useAuthorize } from '@/hooks/permission'
import { useModal } from '@/hooks/modal'

defineProps<{ tagGroups: TagOptionGroupVO[] }>()
const emit = defineEmits<{ (e: 'submit-success'): void }>()

const { visible, openModal, closeModal } = useModal()
const { hasPermission } = useAuthorize()
const { formAction } = useFormAction()

let sequence = 0
type Code = Activity['redeemCodes'][number] & { key: number; dateRange?: [string, string] }

const initialLockedFields = ref<LockableField[]>([])
const pendingUnlockFields = ref<LockableField[]>([])
const savedBeforeUnlock = ref<Partial<Record<LockableField, any>>>({})
const officialSnapshot = ref<OfficialFieldValues | undefined>()

function initial(record?: Activity) {
  const redeemCodes: Code[] = (record?.redeemCodes || []).map(row => ({
    ...row,
    key: ++sequence,
    dateRange:
      row.effectiveDate || row.expireDate
        ? [row.effectiveDate || '', row.expireDate || '']
        : undefined
  }))
  return {
    title: '',
    gameLine: 'LOL',
    publishStatus: 'DRAFT' as const,
    allDay: false,
    longTerm: false,
    pinned: false,
    sortOrder: 0,
    ...record,
    tagIds: record?.tags ? record.tags.map(t => t.id) : [],
    earlyChannel: record?.earlyChannel || '掌盟',
    redeemCodes
  }
}

const model = ref<Omit<Activity, 'redeemCodes'> & { redeemCodes: Code[]; tagIds: number[] }>(
  initial()
)
const dateFormat = computed(() => (model.value.allDay ? 'YYYY-MM-DD' : 'YYYY-MM-DD HH:mm:ss'))
const isSyncedActivity = computed(() => !!model.value.source && model.value.source !== 'MANUAL')
const activeLockedFields = computed(() =>
  initialLockedFields.value.filter(field => !pendingUnlockFields.value.includes(field))
)

const required = (label: string) => [{ required: true, message: '请填写' + label }]
const { submitLoading, validateAndSubmit, validateInfos, clearValidate } = useAdminForm<Activity>(
  formAction,
  { [FormAction.CREATE]: createActivity, [FormAction.UPDATE]: editActivity },
  model,
  {
    title: required('标题'),
    gameLine: required('游戏线'),
    category: required('主分类'),
    startTime: required('开始时间'),
    sortOrder: required('排序权重')
  }
)

function isFieldLocked(field: LockableField): boolean {
  return (
    isSyncedActivity.value &&
    initialLockedFields.value.includes(field) &&
    !pendingUnlockFields.value.includes(field)
  )
}

function isFieldPendingUnlock(field: LockableField): boolean {
  return isSyncedActivity.value && pendingUnlockFields.value.includes(field)
}

function formatDateForModel(val: string | null | undefined, end = false): string | undefined {
  if (!val) return undefined
  return model.value.allDay ? val.slice(0, 10) : time(val, end)
}

function unlockField(field: LockableField) {
  savedBeforeUnlock.value[field] = (model.value as any)[field]
  if (!pendingUnlockFields.value.includes(field)) {
    pendingUnlockFields.value.push(field)
  }
  const snap = officialSnapshot.value
  if (snap && field in snap) {
    if (field === 'startTime') {
      model.value.startTime = formatDateForModel(snap.startTime, false)
    } else if (field === 'endTime') {
      model.value.endTime = formatDateForModel(snap.endTime, true)
    } else if (field === 'allDay') {
      model.value.allDay = Boolean(snap.allDay)
      normalizeDates()
    } else if (field === 'sortOrder') {
      model.value.sortOrder = snap.sortOrder ?? 0
    } else if (field === 'title') {
      model.value.title = snap.title ?? ''
    } else if (field === 'coverUrl') {
      model.value.coverUrl = snap.coverUrl ?? undefined
    } else if (field === 'externalUrl') {
      model.value.externalUrl = snap.externalUrl ?? undefined
    }
  }
}

function revertUnlock(field: LockableField) {
  if (field in savedBeforeUnlock.value) {
    ;(model.value as any)[field] = savedBeforeUnlock.value[field]
    if (field === 'allDay') normalizeDates()
  }
  pendingUnlockFields.value = pendingUnlockFields.value.filter(f => f !== field)
}

function onManualEdit(field: LockableField) {
  if (pendingUnlockFields.value.includes(field)) {
    pendingUnlockFields.value = pendingUnlockFields.value.filter(f => f !== field)
  }
}

function onAllDayChange() {
  onManualEdit('allDay')
  normalizeDates()
}

function addCode() {
  model.value.redeemCodes.push({ key: ++sequence, code: '' })
}

function time(value: string | undefined, end = false) {
  if (!value) return undefined
  return value.length === 10 ? value + (end ? ' 23:59:59' : ' 00:00:00') : value
}

function normalizeDates() {
  const m = model.value
  m.startTime = m.allDay ? m.startTime?.slice(0, 10) : time(m.startTime)
  m.endTime = m.allDay ? m.endTime?.slice(0, 10) : time(m.endTime, true)
}

function save(publish: boolean) {
  const m = model.value
  const invalid = m.redeemCodes.findIndex(row => !row.code.trim())
  if (invalid >= 0) return message.warning('请填写第' + (invalid + 1) + '行口令码')
  const invalidRange = m.redeemCodes.findIndex(row => {
    const [start, end] = row.dateRange || []
    return Boolean(start && end && end < start)
  })
  if (invalidRange >= 0) {
    return message.warning('第' + (invalidRange + 1) + '行口令码截止日期不能早于生效日期')
  }
  validateAndSubmit(
    {
      ...m,
      title: m.title.trim(),
      expectedStatus: m.id ? m.publishStatus : undefined,
      publishStatus: publish ? 'PUBLISHED' : m.publishStatus,
      startTime: time(m.startTime),
      endTime: m.longTerm ? undefined : time(m.endTime, true),
      earlyChannel: m.earlyStartTime ? m.earlyChannel : undefined,
      tagIds: [...(m.tagIds || [])],
      unlockFields: pendingUnlockFields.value.length ? [...pendingUnlockFields.value] : undefined,
      redeemCodes: m.redeemCodes.map(({ code, note, dateRange }) => {
        const [start, end] = dateRange || []
        return {
          code,
          note,
          effectiveDate: start || undefined,
          expireDate: end || undefined
        }
      })
    },
    {
      onSuccess: () => {
        closeModal()
        emit('submit-success')
      }
    }
  )
}

defineExpose({
  open(record?: Activity) {
    formAction.value = record ? FormAction.UPDATE : FormAction.CREATE
    initialLockedFields.value = record?.lockedFields ? [...record.lockedFields] : []
    pendingUnlockFields.value = []
    savedBeforeUnlock.value = {}
    officialSnapshot.value = record?.officialValues
    model.value = initial(record)
    normalizeDates()
    clearValidate()
    openModal()
  }
})
</script>

<style scoped lang="less">
.ant-picker {
  width: 100%;
}

.code {
  margin-bottom: 10px;
}

.field-label-bar {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.lock-tag {
  margin-right: 0;
  font-size: 11px;
  line-height: 18px;
  padding: 0 5px;
}

.unlock-link {
  font-size: 12px;
  font-weight: 400;
}
</style>
