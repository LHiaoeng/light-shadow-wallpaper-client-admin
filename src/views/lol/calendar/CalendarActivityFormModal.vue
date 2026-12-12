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
    <a-form layout="vertical" :model="model">
      <a-divider orientation="left">基础与时间 · 北京时间</a-divider>
      <a-row :gutter="16">
        <a-col :span="12">
          <a-form-item label="标题" v-bind="validateInfos.title">
            <a-input v-model:value="model.title" :maxlength="128" show-count />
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
        <a-col :span="6">
          <a-form-item label="长期有效"><a-switch v-model:checked="model.longTerm" /></a-form-item>
        </a-col>
        <a-col :span="6">
          <a-form-item label="全天">
            <a-switch v-model:checked="model.allDay" @change="normalizeDates" />
          </a-form-item>
        </a-col>
        <a-col :span="6">
          <a-form-item label="置顶"><a-switch v-model:checked="model.pinned" /></a-form-item>
        </a-col>
        <a-col :span="6">
          <a-form-item label="排序权重" v-bind="validateInfos.sortOrder">
            <a-input-number v-model:value="model.sortOrder" :precision="0" />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="开始时间" v-bind="validateInfos.startTime">
            <a-date-picker
              :key="dateFormat"
              v-model:value="model.startTime"
              :format="dateFormat"
              :value-format="dateFormat"
              :show-time="!model.allDay"
            />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="结束时间（可留空待定）">
            <a-date-picker
              :key="dateFormat"
              v-model:value="model.endTime"
              :format="dateFormat"
              :value-format="dateFormat"
              :show-time="!model.allDay"
              :disabled="model.longTerm"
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
      <a-form-item label="封面图">
        <wallpaper-resource-upload
          v-if="hasPermission('wallpaper:wallpaper:upload')"
          v-model:value="model.coverUrl"
          upload-directory="lol/calendar"
          preview-type="image"
          accept="image/*"
        />
        <template v-else>
          <a-input
            v-model:value="model.coverUrl"
            :maxlength="512"
            placeholder="请输入封面链接（上传需要壁纸上传权限）"
            allow-clear
          />
          <a-image v-if="model.coverUrl" :src="model.coverUrl" :width="320" />
        </template>
      </a-form-item>
      <a-row :gutter="16">
        <a-col :span="14">
          <a-form-item label="活动链接">
            <a-input
              v-model:value="model.externalUrl"
              :maxlength="512"
              allow-clear
              placeholder="https://"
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
        <a-col :span="7">
          <a-date-picker
            v-model:value="row.effectiveDate"
            value-format="YYYY-MM-DD"
            placeholder="留空则全期通用"
          />
        </a-col>
        <a-col :span="8"><a-input v-model:value="row.code" placeholder="口令码（必填）" /></a-col>
        <a-col :span="7"><a-input v-model:value="row.note" placeholder="备注（选填）" /></a-col>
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
import { DictSelect } from '@/components/Dict'
import WallpaperResourceUpload from '@/views/wallpaper/wallpaper/WallpaperResourceUpload.vue'
import { createActivity, editActivity } from '@/api/lol/calendar'
import { internalRoutes, type Activity } from '@/api/lol/calendar/types'
import { FormAction, useAdminForm, useFormAction } from '@/hooks/form'
import { useAuthorize } from '@/hooks/permission'
import { useModal } from '@/hooks/modal'
const emit = defineEmits<{ (e: 'submit-success'): void }>()
const { visible, openModal, closeModal } = useModal()
const { hasPermission } = useAuthorize()
const { formAction } = useFormAction()
let sequence = 0
type Code = Activity['redeemCodes'][number] & { key: number }
function initial(record?: Activity) {
  const redeemCodes: Code[] = (record?.redeemCodes || []).map(row => ({ ...row, key: ++sequence }))
  return {
    title: '',
    gameLine: 'LOL',
    publishStatus: 'DRAFT' as const,
    allDay: false,
    longTerm: false,
    pinned: false,
    sortOrder: 0,
    ...record,
    earlyChannel: record?.earlyChannel || '掌盟',
    redeemCodes
  }
}
const model = ref<Omit<Activity, 'redeemCodes'> & { redeemCodes: Code[] }>(initial())
const dateFormat = computed(() => (model.value.allDay ? 'YYYY-MM-DD' : 'YYYY-MM-DD HH:mm:ss'))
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
  validateAndSubmit(
    {
      ...m,
      title: m.title.trim(),
      expectedStatus: m.id ? m.publishStatus : undefined,
      publishStatus: publish ? 'PUBLISHED' : m.publishStatus,
      startTime: time(m.startTime),
      endTime: m.longTerm ? undefined : time(m.endTime, true),
      earlyChannel: m.earlyStartTime ? m.earlyChannel : undefined,
      redeemCodes: m.redeemCodes.map(({ code, note, effectiveDate }) => ({
        code,
        note,
        effectiveDate
      }))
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
    model.value = initial(record)
    normalizeDates()
    clearValidate()
    openModal()
  }
})
</script>
<style scoped>
.ant-picker {
  width: 100%;
}
.code {
  margin-bottom: 10px;
}
</style>
