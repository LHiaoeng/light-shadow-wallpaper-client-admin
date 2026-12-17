<template>
  <a-space v-if="visibleGroups.length" direction="vertical" :size="16" style="width: 100%">
    <a-card
      v-for="group in visibleGroups"
      :key="group.groupKey"
      :title="t(group.groupKey)"
      :bordered="false"
      :body-style="{ padding: 0 }"
    >
      <vue-draggable
        :model-value="group.items"
        :disabled="!editing"
        :animation="200"
        ghost-class="shortcut-drag-ghost"
        class="shortcut-grid-wrap"
        @update:model-value="items => handleReorder(group.groupKey, items, group.defaultTargets)"
      >
        <a-card-grid
          v-for="item in group.items"
          :key="item.target"
          class="shortcut-grid-item"
          :class="{ 'is-editing': editing }"
          @click="handleClick(item.target)"
        >
          <a-space :size="10" align="center">
            <holder-outlined v-if="editing" class="shortcut-drag-handle" />
            <component :is="item.icon" class="shortcut-icon" />
            <a-typography-text strong>{{ t(item.titleKey) }}</a-typography-text>
          </a-space>
        </a-card-grid>
      </vue-draggable>
    </a-card>
  </a-space>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { HolderOutlined } from '@ant-design/icons-vue'
import { VueDraggable } from 'vue-draggable-plus'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { shortcutGroups, useShortcutVisible, type ShortcutItem } from '../shortcuts'

const props = withDefaults(
  defineProps<{
    editing?: boolean
    getShortcutOrder?: (groupKey: string, defaultTargets: readonly string[]) => string[]
  }>(),
  {
    editing: false,
    getShortcutOrder: undefined
  }
)

const emit = defineEmits<{
  'update-order': [groupKey: string, targets: string[], defaultTargets: string[]]
}>()

const { t } = useI18n()
const router = useRouter()
const isVisible = useShortcutVisible()

const visibleGroups = computed(() =>
  shortcutGroups
    .map(group => {
      const visibleItems = group.items.filter(item => isVisible(item.target))
      const defaultTargets = visibleItems.map(item => item.target)
      const orderedTargets = props.getShortcutOrder
        ? props.getShortcutOrder(group.groupKey, defaultTargets)
        : defaultTargets
      const byTarget = new Map(visibleItems.map(item => [item.target, item]))
      const orderedItems = orderedTargets
        .map(target => byTarget.get(target))
        .filter((item): item is ShortcutItem => Boolean(item))

      return {
        ...group,
        defaultTargets,
        items: orderedItems
      }
    })
    .filter(group => group.items.length > 0)
)

const handleClick = (target: string) => {
  if (props.editing) return
  router.push(target)
}

const handleReorder = (
  groupKey: string,
  items: ShortcutItem[],
  defaultTargets: string[]
) => {
  emit(
    'update-order',
    groupKey,
    items.map(item => item.target),
    defaultTargets
  )
}
</script>

<style scoped lang="less">
@import (reference) 'ant-design-vue/es/style/themes/default.less';

.shortcut-grid-wrap {
  display: flex;
  flex-wrap: wrap;
}

.shortcut-grid-item {
  width: 20%;
  text-align: center;
  cursor: pointer;

  &.is-editing {
    cursor: grab;
    user-select: none;

    &:active {
      cursor: grabbing;
    }
  }
}

.shortcut-drag-handle {
  display: block;
  color: rgba(0, 0, 0, 0.35);
}

.shortcut-icon {
  display: block;
  font-size: 16px;
  color: var(--ant-primary-color, @primary-color);
}

.shortcut-drag-ghost {
  opacity: 0.45;
}

@media (max-width: 1199px) {
  .shortcut-grid-item {
    width: 33.3333%;
  }
}

@media (max-width: 767px) {
  .shortcut-grid-item {
    width: 50%;
  }
}

@media (max-width: 479px) {
  .shortcut-grid-item {
    width: 100%;
  }
}
</style>
