<template>
  <a-modal
    :visible="visible"
    :width="520"
    :title="model.id ? '编辑标签分组' : '新增标签分组'"
    :mask-closable="false"
    :confirm-loading="submitLoading"
    destroy-on-close
    @ok="handleSubmit"
    @cancel="closeModal"
  >
    <a-form layout="vertical" :model="model">
      <a-form-item label="分组名称" v-bind="validateInfos.name">
        <a-input
          v-model:value="model.name"
          :maxlength="64"
          show-count
          placeholder="如：活动系列、通用主题、画面风格"
        />
      </a-form-item>
      <a-form-item
        label="适用业务模块"
        extra="留空表示全局通用（所有模块均可使用该分组下的标签）；勾选具体模块则仅对所选模块可见。"
      >
        <dict-select
          v-model:value="model.bizTypes"
          dict-code="sys_tag_biz_type"
          mode="multiple"
          allow-clear
          placeholder="留空即为全局通用"
        />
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
          :rows="3"
          show-count
          placeholder="选填，说明该分组的使用规范"
        />
      </a-form-item>
    </a-form>
  </a-modal>
</template>

<script setup lang="ts">
import { DictSelect } from '@/components/Dict'
import { createTagGroup, updateTagGroup } from '@/api/system/tag'
import type { SysTagGroupDTO, SysTagGroupVO } from '@/api/system/tag/types'
import { FormAction, useAdminForm, useFormAction } from '@/hooks/form'
import { useModal } from '@/hooks/modal'

const emit = defineEmits<{ (e: 'submit-success'): void }>()

const { visible, openModal, closeModal } = useModal()
const { formAction } = useFormAction()

function initial(record?: SysTagGroupVO): SysTagGroupDTO {
  return {
    id: record?.id,
    name: record?.name ?? '',
    bizTypes: record?.bizTypes ? [...record.bizTypes] : [],
    sortOrder: record?.sortOrder ?? 0,
    enabled: record?.enabled ?? true,
    remarks: record?.remarks ?? ''
  }
}

const model = ref<SysTagGroupDTO>(initial())

const { submitLoading, validateAndSubmit, validateInfos, clearValidate } =
  useAdminForm<SysTagGroupDTO>(
    formAction,
    { [FormAction.CREATE]: createTagGroup, [FormAction.UPDATE]: updateTagGroup },
    model,
    {
      name: [{ required: true, message: '请输入分组名称' }],
      sortOrder: [{ required: true, message: '请输入排序值' }]
    }
  )

function handleSubmit() {
  validateAndSubmit(
    {
      ...model.value,
      name: model.value.name.trim(),
      bizTypes: Array.isArray(model.value.bizTypes) ? model.value.bizTypes : [],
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
  open(record?: SysTagGroupVO) {
    formAction.value = record ? FormAction.UPDATE : FormAction.CREATE
    model.value = initial(record)
    clearValidate()
    openModal()
  }
})
</script>
