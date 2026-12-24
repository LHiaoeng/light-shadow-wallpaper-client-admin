<template>
  <span v-if="!tags?.length" class="tag-empty">-</span>
  <div v-else class="tag-badge-list">
    <a-tooltip v-for="tag in tags" :key="tag.id" :title="tooltipText(tag)">
      <a-tag
        :color="tag.color || 'default'"
        :class="{ 'tag-badge-disabled': !tag.enabled || !tag.groupEnabled }"
      >
        {{ tag.name }}
      </a-tag>
    </a-tooltip>
  </div>
</template>

<script setup lang="ts">
import type { TagItemVO } from '@/api/system/tag/types'

defineProps<{
  tags?: TagItemVO[]
}>()

function tooltipText(tag: TagItemVO): string {
  const parts = [tag.groupName]
  if (!tag.groupEnabled) parts.push('分组已停用')
  else if (!tag.enabled) parts.push('标签已停用')
  return parts.join(' · ')
}
</script>

<style scoped lang="less">
.tag-empty {
  color: rgba(0, 0, 0, 0.25);
}

.tag-badge-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;

  :deep(.ant-tag) {
    margin-right: 0;
  }
}

.tag-badge-disabled {
  opacity: 0.6;
  border-style: dashed;
}
</style>
