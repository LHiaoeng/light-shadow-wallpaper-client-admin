<template>
  <div class="tag-group-select-wrap">
    <a-select
      :value="value"
      mode="multiple"
      allow-clear
      show-search
      :virtual="false"
      :disabled="disabled"
      :placeholder="placeholder"
      :max-tag-count="maxTagCount"
      :filter-option="filterOption"
      class="tag-group-select"
      @update:value="onChange"
    >
      <a-select-opt-group v-for="group in visibleGroups" :key="'group-' + group.id">
        <template #label>
          <span class="group-header">
            <span>{{ group.name }}</span>
            <span v-if="group.global" class="group-scope-pill">全局</span>
            <span v-if="!group.enabled" class="group-disabled-pill">已停用</span>
          </span>
        </template>
        <a-select-option
          v-for="tag in group.tags"
          :key="'tag-' + tag.id"
          :value="tag.id"
          :disabled="isOptionDisabled(group, tag)"
          :search-text="group.name + ' ' + tag.name"
        >
          <span class="tag-option-item">
            <span class="tag-dot" :style="{ backgroundColor: tagDotColor(tag.color) }" />
            <span>{{ tag.name }}</span>
            <span v-if="!tag.enabled || !group.enabled" class="tag-option-muted">（停用）</span>
          </span>
        </a-select-option>
      </a-select-opt-group>
    </a-select>
    <a-button
      v-if="showManageLink && hasPermission('system:tag:read')"
      type="link"
      size="small"
      class="manage-link"
      @click="goTagManage"
    >
      管理标签
    </a-button>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useAuthorize } from '@/hooks/permission'
import { tagDotColor, type TagItemVO, type TagOptionGroupVO } from '@/api/system/tag/types'

const props = withDefaults(
  defineProps<{
    value?: number[]
    groups: TagOptionGroupVO[]
    mode?: 'filter' | 'bind'
    placeholder?: string
    disabled?: boolean
    maxTagCount?: number | 'responsive'
    showManageLink?: boolean
  }>(),
  {
    value: () => [],
    mode: 'bind',
    placeholder: '请选择标签',
    disabled: false,
    maxTagCount: 'responsive',
    showManageLink: false
  }
)

const emit = defineEmits<{
  (e: 'update:value', val: number[]): void
  (e: 'change', val: number[]): void
}>()

const router = useRouter()
const { hasPermission } = useAuthorize()

const selectedSet = computed(() => new Set(props.value || []))

const visibleGroups = computed(() => {
  if (props.mode === 'filter') {
    return props.groups.filter(g => g.tags.length > 0)
  }
  return props.groups
    .map(group => {
      const tags = group.tags.filter(
        tag => (group.enabled && tag.enabled) || selectedSet.value.has(tag.id)
      )
      return { ...group, tags }
    })
    .filter(group => group.tags.length > 0)
})

function isOptionDisabled(group: TagOptionGroupVO, tag: TagItemVO): boolean {
  if (props.mode === 'filter') return false
  return !(group.enabled && tag.enabled)
}

function filterOption(input: string, option: any): boolean {
  const text = String(option?.['search-text'] ?? option?.searchText ?? '')
  return text.toLowerCase().includes(input.trim().toLowerCase())
}

function onChange(val: number[] | undefined) {
  const next = Array.isArray(val) ? val : []
  emit('update:value', next)
  emit('change', next)
}

function goTagManage() {
  router.push('/system/tag')
}
</script>

<style scoped lang="less">
.tag-group-select-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.tag-group-select {
  flex: 1;
  min-width: 0;
}

.manage-link {
  padding: 0 4px;
  flex-shrink: 0;
}

.group-header {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  color: rgba(0, 0, 0, 0.72);
}

.group-scope-pill {
  font-size: 11px;
  font-weight: 500;
  color: #1890ff;
  background: #e6f7ff;
  border-radius: 3px;
  padding: 0 5px;
  line-height: 16px;
}

.group-disabled-pill {
  font-size: 11px;
  font-weight: 400;
  color: rgba(0, 0, 0, 0.45);
}

.tag-option-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.tag-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.tag-option-muted {
  color: rgba(0, 0, 0, 0.45);
  font-size: 12px;
}
</style>
