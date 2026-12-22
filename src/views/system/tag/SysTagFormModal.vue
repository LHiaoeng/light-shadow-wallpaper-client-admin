<template>
  <a-modal
    :visible="visible"
    :width="540"
    :title="model.id ? '编辑标签' : '新增标签'"
    :mask-closable="false"
    :confirm-loading="submitLoading"
    destroy-on-close
    @ok="handleSubmit"
    @cancel="closeModal"
  >
    <a-form layout="vertical" :model="model">
      <a-form-item label="所属分组" v-bind="validateInfos.groupId">
        <a-select
          v-model:value="model.groupId"
          placeholder="请选择标签分组"
          show-search
          option-filter-prop="label"
        >
          <a-select-option
            v-for="group in groups"
            :key="group.id"
            :value="group.id"
            :label="group.name"
          >
            {{ group.name }}{{ group.global ? '（全局通用）' : ''
            }}{{ group.enabled ? '' : '（已停用）' }}
          </a-select-option>
        </a-select>
      </a-form-item>
      <a-form-item label="标签名称" v-bind="validateInfos.name" extra="全平台标签名称唯一。">
        <a-input
          v-model:value="model.name"
          :maxlength="64"
          show-count
          placeholder="请输入标签名称"
        />
      </a-form-item>
      <a-form-item label="标签颜色">
        <div class="color-picker-block">
          <div class="color-swatches">
            <a-tooltip
              v-for="preset in TAG_COLOR_PRESETS"
              :key="preset.value"
              :title="preset.label"
            >
              <button
                type="button"
                class="color-swatch"
                :class="{ active: model.color === preset.value }"
                :style="{ backgroundColor: preset.hex }"
                @click="model.color = preset.value"
              />
            </a-tooltip>
            <a-tooltip title="默认无色">
              <button
                type="button"
                class="color-swatch color-swatch-none"
                :class="{ active: !model.color }"
                @click="model.color = undefined"
              >
                无
              </button>
            </a-tooltip>
          </div>
          <div class="color-custom-row">
            <a-input
              v-model:value="model.color"
              :maxlength="32"
              allow-clear
              placeholder="预设名（如 blue）或十六进制色值（如 #1677ff）"
              style="flex: 1"
            />
            <span class="color-preview-label">预览：</span>
            <a-tag :color="model.color || 'default'" style="margin-right: 0">
              {{ model.name?.trim() || '示例标签' }}
            </a-tag>
          </div>
        </div>
      </a-form-item>
      <a-row :gutter="16">
        <a-col :span="12">
          <a-form-item label="排序（升序）" v-bind="validateInfos.sortOrder">
            <a-input-number v-model:value="model.sortOrder" :precision="0" style="width: 100%" />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="启用状态">
            <a-switch
              v-model:checked="model.enabled"
              checked-children="启用"
              un-checked-children="停用"
            />
          </a-form-item>
        </a-col>
      </a-row>
      <a-form-item label="备注">
        <a-textarea
          v-model:value="model.remarks"
          :maxlength="255"
          :rows="2"
          show-count
          placeholder="选填"
        />
      </a-form-item>
    </a-form>
  </a-modal>
</template>

<script setup lang="ts">
import { createTag, updateTag } from '@/api/system/tag'
import {
  TAG_COLOR_PRESETS,
  type SysTagDTO,
  type SysTagGroupVO,
  type SysTagVO
} from '@/api/system/tag/types'
import { FormAction, useAdminForm, useFormAction } from '@/hooks/form'
import { useModal } from '@/hooks/modal'

defineProps<{
  groups: SysTagGroupVO[]
}>()

const emit = defineEmits<{ (e: 'submit-success'): void }>()

const { visible, openModal, closeModal } = useModal()
const { formAction } = useFormAction()

function initial(record?: SysTagVO, defaultGroupId?: number): SysTagDTO {
  return {
    id: record?.id,
    groupId: record?.groupId ?? defaultGroupId,
    name: record?.name ?? '',
    color: record?.color ?? 'blue',
    sortOrder: record?.sortOrder ?? 0,
    enabled: record?.enabled ?? true,
    remarks: record?.remarks ?? ''
  }
}

const model = ref<SysTagDTO>(initial())

const { submitLoading, validateAndSubmit, validateInfos, clearValidate } = useAdminForm<SysTagDTO>(
  formAction,
  { [FormAction.CREATE]: createTag, [FormAction.UPDATE]: updateTag },
  model,
  {
    groupId: [{ required: true, message: '请选择所属分组' }],
    name: [{ required: true, message: '请输入标签名称' }],
    sortOrder: [{ required: true, message: '请输入排序值' }]
  }
)

function handleSubmit() {
  validateAndSubmit(
    {
      ...model.value,
      name: model.value.name.trim(),
      color: model.value.color?.trim() || undefined,
      remarks: model.value.remarks?.trim() || undefined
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
  open(record?: SysTagVO, defaultGroupId?: number) {
    formAction.value = record ? FormAction.UPDATE : FormAction.CREATE
    model.value = initial(record, defaultGroupId)
    clearValidate()
    openModal()
  }
})
</script>

<style scoped lang="less">
.color-picker-block {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.color-swatches {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.color-swatch {
  width: 24px;
  height: 24px;
  border-radius: 4px;
  border: 2px solid transparent;
  cursor: pointer;
  padding: 0;
  transition: transform 0.15s ease, box-shadow 0.15s ease;

  &:hover {
    transform: scale(1.1);
  }

  &.active {
    border-color: #000;
    box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.3);
  }
}

.color-swatch-none {
  background: #fafafa;
  border: 1px dashed #d9d9d9;
  font-size: 11px;
  color: rgba(0, 0, 0, 0.45);
  line-height: 20px;
}

.color-custom-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.color-preview-label {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
  flex-shrink: 0;
}
</style>
