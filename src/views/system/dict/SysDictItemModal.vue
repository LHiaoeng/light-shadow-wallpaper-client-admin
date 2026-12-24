<template>
  <a-modal
    :title="title"
    :visible="visible"
    :mask-closable="false"
    :body-style="{ padding: '16px 20px 20px' }"
    :footer="null"
    :width="1040"
    @cancel="handleClose"
  >
    <!-- 字典项全量列表与拖拽排序区域 -->
    <div v-show="tableShow" class="dict-item-panel">
      <div class="dict-item-toolbar">
        <div class="dict-item-toolbar__left">
          <new-button
            v-if="hasPermission('system:dict:add')"
            :disabled="sorting"
            @click="handleNew"
          />
          <span v-if="canSort && items.length > 1" class="dict-sort-hint">
            <holder-outlined class="dict-sort-hint__icon" />
            <span>拖动行或左侧手柄调整顺序，松手自动保存</span>
          </span>
        </div>
        <div class="dict-item-toolbar__right">
          <span v-if="sorting" class="dict-sort-saving">
            <loading-outlined spin />
            <span>正在保存排序...</span>
          </span>
          <span class="dict-item-count">共 {{ items.length }} 项</span>
          <a-button
            size="small"
            :loading="tableLoading"
            :disabled="sorting"
            @click="() => loadItems()"
          >
            <template #icon><reload-outlined /></template>
            刷新
          </a-button>
        </div>
      </div>

      <a-table
        class="dict-item-table"
        row-key="id"
        size="middle"
        :data-source="items"
        :columns="columns"
        :pagination="false"
        :loading="tableLoading"
        :scroll="{ x: 880, y: 440 }"
        :custom-row="customRow"
        :row-class-name="rowClassName"
      >
        <template #emptyText>
          <a-empty description="暂无字典项" />
        </template>

        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'drag'">
            <span
              class="dict-drag-handle"
              :class="{ 'dict-drag-handle--disabled': sorting || items.length <= 1 }"
              title="按住拖动排序"
            >
              <holder-outlined />
            </span>
          </template>

          <template v-else-if="column.key === 'sort'">
            <span class="dict-sort-badge">{{ record.sort ?? '-' }}</span>
          </template>

          <template v-else-if="column.key === 'name'">
            <div class="dict-name-cell">
              <span class="dict-name-cell__text" :title="record.name">{{ record.name }}</span>
              <a-tag
                v-if="record.status === DictItemStatus.DISABLED"
                class="dict-disabled-tag"
                color="default"
              >
                停用
              </a-tag>
            </div>
          </template>

          <template v-else-if="column.key === 'status'">
            <a-switch
              size="small"
              :checked-value="DictItemStatus.ENABLED"
              :un-checked-value="DictItemStatus.DISABLED"
              :checked="record.status"
              :disabled="sorting || !hasPermission('system:dict:edit')"
              @change="(checked: unknown) => handleUpdateStatus(record, checked)"
            />
          </template>

          <template v-else-if="column.key === 'operate'">
            <operation-group>
              <a
                v-if="hasPermission('system:dict:edit')"
                :class="{ 'dict-action-disabled': sorting }"
                @click="!sorting && handleEdit(record)"
              >
                编辑
              </a>
              <delete-text-button
                v-if="hasPermission('system:dict:del')"
                :disabled="sorting"
                @confirm="handleDelete(record)"
              />
            </operation-group>
          </template>
        </template>
      </a-table>
    </div>

    <sys-dict-item-form
      v-show="!tableShow"
      ref="sysDictItemFormRef"
      @show-table="setTableShow(true)"
      @submit-success="handleFormSubmitSuccess"
    />
  </a-modal>
</template>

<script setup lang="ts">
import { message } from 'ant-design-vue'
import type { TableColumnType } from 'ant-design-vue'
import { HolderOutlined, LoadingOutlined, ReloadOutlined } from '@ant-design/icons-vue'
import { useToggle } from '@vueuse/core'
import { useModal } from '@/hooks/modal'
import { useAuthorize } from '@/hooks/permission'
import { DictItemStatus } from '@/api/system/dict/types'
import type { SysDictItemPageVO, SysDictPageVO } from '@/api/system/dict/types'
import {
  listDictItems,
  removeDictItem,
  sortDictItems,
  updateDictItemStatus
} from '@/api/system/dict'
import { doRequest } from '@/utils/axios/request'
import { useDictStore } from '@/stores/dict-store'
import SysDictItemForm from '@/views/system/dict/SysDictItemForm.vue'
import { NewButton, DeleteTextButton } from '@/components/Button'
import { OperationGroup } from '@/components/Operation'
import {
  computeDropTargetIndex,
  getNextDictItemSort,
  reorderDictItemList,
  resolveDropPlacement,
  type DropPlacement
} from '@/views/system/dict/dict-item-sort-state'

// 鉴权方法
const { hasPermission } = useAuthorize()
const dictStore = useDictStore()

const sysDictItemFormRef = ref<InstanceType<typeof SysDictItemForm>>()

// 显示表格或表单
const [tableShow, setTableShow] = useToggle(true)
const tableLoading = ref(false)
const items = ref<SysDictItemPageVO[]>([])

const { title, visible, openModal, closeModal } = useModal()

// 当前打开的字典标识、弹窗会话代次与按字典隔离的在途排序锁
const currentDictCode = ref('')
let modalSession = 0
let loadSeq = 0
const sortingDictCodes = reactive<Record<string, boolean>>({})

const canSort = computed(() => hasPermission('system:dict:edit'))
const sorting = computed(() => Boolean(currentDictCode.value && sortingDictCodes[currentDictCode.value]))

// 拖拽状态
const draggingIndex = ref<number | null>(null)
const dragOverIndex = ref<number | null>(null)
const dropPlacement = ref<DropPlacement | null>(null)

const resetDragState = () => {
  draggingIndex.value = null
  dragOverIndex.value = null
  dropPlacement.value = null
}

const isInteractiveTarget = (target: EventTarget | null): boolean => {
  if (!(target instanceof HTMLElement)) {
    return false
  }
  return Boolean(
    target.closest('button, a, input, textarea, select, .ant-switch, .ant-popover, .ant-btn')
  )
}

const isCurrentSession = (targetDictCode: string, targetSession: number): boolean => {
  return targetSession === modalSession && targetDictCode === currentDictCode.value
}

const resolveRowDropPlacement = (event: DragEvent, rowElement: HTMLElement | null): DropPlacement => {
  if (!rowElement) {
    return 'before'
  }
  const rect = rowElement.getBoundingClientRect()
  return resolveDropPlacement(event.clientY, rect.top, rect.height)
}

/* 加载当前字典全部字典项 */
const loadItems = (targetDictCode = currentDictCode.value, targetSession = modalSession) => {
  if (!targetDictCode) {
    items.value = []
    return
  }
  const requestSeq = ++loadSeq
  tableLoading.value = true
  doRequest(listDictItems(targetDictCode), {
    onSuccess: res => {
      if (requestSeq === loadSeq && isCurrentSession(targetDictCode, targetSession)) {
        items.value = Array.isArray(res.data) ? res.data : []
      }
    },
    onFinally: () => {
      if (requestSeq === loadSeq && isCurrentSession(targetDictCode, targetSession)) {
        tableLoading.value = false
      }
    }
  })
}

/* 拖拽松手后乐观更新并立即保存 */
const handleReorder = (fromIndex: number, toIndex: number) => {
  const requestDictCode = currentDictCode.value
  const requestSession = modalSession
  if (!canSort.value || !requestDictCode || sortingDictCodes[requestDictCode]) {
    return
  }
  const { changed, nextItems, itemIds } = reorderDictItemList(items.value, fromIndex, toIndex)
  if (!changed) {
    return
  }

  const previousItems = items.value
  items.value = nextItems
  sortingDictCodes[requestDictCode] = true

  const rollbackIfCurrent = () => {
    if (isCurrentSession(requestDictCode, requestSession)) {
      items.value = previousItems
    }
  }

  doRequest(sortDictItems({ dictCode: requestDictCode, itemIds }), {
    successMessage: false,
    onSuccess: () => {
      message.success('排序已保存')
      dictStore.refreshDict(requestDictCode)
    },
    onFail: rollbackIfCurrent,
    onError: rollbackIfCurrent,
    onFinally: () => {
      delete sortingDictCodes[requestDictCode]
    }
  })
}

/* 表格行拖拽事件绑定 */
const customRow = (record: SysDictItemPageVO, index?: number) => {
  const rowIndex = index ?? -1
  const draggable = canSort.value && !sorting.value && items.value.length > 1

  return {
    draggable,
    onDragstart: (event: DragEvent) => {
      if (!draggable || rowIndex < 0 || isInteractiveTarget(event.target)) {
        event.preventDefault()
        return
      }
      draggingIndex.value = rowIndex
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('text/plain', String(record.id))
      }
    },
    onDragover: (event: DragEvent) => {
      if (!draggable || draggingIndex.value === null || rowIndex < 0) {
        return
      }
      event.preventDefault()
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = 'move'
      }
      const rowElement = event.currentTarget as HTMLElement | null
      if (!rowElement) {
        return
      }
      dragOverIndex.value = rowIndex
      dropPlacement.value = resolveRowDropPlacement(event, rowElement)
    },
    onDrop: (event: DragEvent) => {
      if (!draggable || draggingIndex.value === null || rowIndex < 0) {
        resetDragState()
        return
      }
      event.preventDefault()
      const fromIndex = draggingIndex.value
      const rowElement = event.currentTarget as HTMLElement | null
      const placement = dropPlacement.value || resolveRowDropPlacement(event, rowElement)
      resetDragState()
      const targetIndex = computeDropTargetIndex(fromIndex, rowIndex, placement)
      handleReorder(fromIndex, targetIndex)
    },
    onDragend: () => {
      resetDragState()
    }
  }
}

/* 表格行状态样式 */
const rowClassName = (record: SysDictItemPageVO, index: number) => {
  const classes: string[] = []
  if (record.status === DictItemStatus.DISABLED) {
    classes.push('dict-item-row--disabled')
  }
  if (draggingIndex.value === index) {
    classes.push('dict-item-row--dragging')
  }
  if (dragOverIndex.value === index && draggingIndex.value !== index) {
    if (dropPlacement.value === 'before') {
      classes.push('dict-item-row--drop-before')
    } else if (dropPlacement.value === 'after') {
      classes.push('dict-item-row--drop-after')
    }
  }
  return classes.join(' ')
}

/* 变更成功后刷新目标字典缓存，并在会话未切换时重载列表 */
const syncAfterMutation = (targetDictCode: string, targetSession: number) => {
  if (targetDictCode) {
    dictStore.refreshDict(targetDictCode)
  }
  if (isCurrentSession(targetDictCode, targetSession)) {
    loadItems(targetDictCode, targetSession)
  }
}

/* 新建字典项 */
const handleNew = () => {
  resetDragState()
  setTableShow(false)
  sysDictItemFormRef.value?.create(currentDictCode.value, getNextDictItemSort(items.value))
}

/* 编辑字典项 */
const handleEdit = (record: SysDictItemPageVO) => {
  resetDragState()
  setTableShow(false)
  sysDictItemFormRef.value?.update(record)
}

/* 表单提交成功 */
const handleFormSubmitSuccess = () => {
  syncAfterMutation(currentDictCode.value, modalSession)
}

/* 删除字典项 */
const handleDelete = (record: SysDictItemPageVO) => {
  const requestDictCode = record.dictCode || currentDictCode.value
  const requestSession = modalSession
  doRequest(removeDictItem(record.id), {
    successMessage: '删除成功！',
    onSuccess: () => syncAfterMutation(requestDictCode, requestSession)
  })
}

/* 修改字典项状态 */
const handleUpdateStatus = (record: SysDictItemPageVO, checked: unknown) => {
  const status = checked as DictItemStatus
  const requestDictCode = record.dictCode || currentDictCode.value
  const requestSession = modalSession
  doRequest(updateDictItemStatus(record.id, status), {
    onSuccess: () => syncAfterMutation(requestDictCode, requestSession)
  })
}

/* 弹窗关闭方法 */
const handleClose = () => {
  modalSession += 1
  resetDragState()
  setTableShow(true)
  closeModal()
  tableLoading.value = false
}

const columns = computed<TableColumnType<SysDictItemPageVO>[]>(() => {
  const cols: TableColumnType<SysDictItemPageVO>[] = []
  if (canSort.value) {
    cols.push({
      key: 'drag',
      title: '',
      width: 44,
      align: 'center'
    })
  }
  cols.push(
    {
      key: 'sort',
      title: '顺序',
      dataIndex: 'sort',
      width: 68,
      align: 'center'
    },
    {
      key: 'name',
      title: '文本值',
      dataIndex: 'name',
      ellipsis: true
    },
    {
      title: '数据值',
      dataIndex: 'value',
      ellipsis: true
    },
    {
      key: 'status',
      title: '状态',
      dataIndex: 'status',
      width: 80,
      align: 'center'
    },
    {
      title: '备注',
      dataIndex: 'remarks',
      ellipsis: true
    },
    {
      title: '创建时间',
      dataIndex: 'createTime',
      width: 156
    },
    {
      key: 'operate',
      title: '操作',
      align: 'center',
      width: 104
    }
  )
  return cols
})

defineExpose({
  open: (record: SysDictPageVO) => {
    modalSession += 1
    currentDictCode.value = record.code
    title.value = `字典项：${record.title}`
    items.value = []
    resetDragState()
    setTableShow(true)
    openModal()
    loadItems(record.code, modalSession)
  }
})
</script>

<style scoped lang="less">
.dict-item-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}

.dict-item-toolbar__left,
.dict-item-toolbar__right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.dict-sort-hint {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.52);
  background: #f5f7fa;
  border-radius: 4px;
  padding: 4px 10px;
}

.dict-sort-hint__icon {
  color: rgba(0, 0, 0, 0.4);
}

.dict-sort-saving {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #1890ff;
}

.dict-item-count {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
}

.dict-drag-handle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 4px;
  color: rgba(0, 0, 0, 0.42);
  cursor: grab;
  transition: color 0.15s ease, background-color 0.15s ease;

  &:hover {
    color: #1890ff;
    background-color: rgba(24, 144, 255, 0.08);
  }

  &:active {
    cursor: grabbing;
  }
}

.dict-drag-handle--disabled {
  cursor: not-allowed;
  opacity: 0.35;

  &:hover {
    color: rgba(0, 0, 0, 0.42);
    background-color: transparent;
  }
}

.dict-sort-badge {
  display: inline-block;
  min-width: 24px;
  padding: 0 6px;
  font-variant-numeric: tabular-nums;
  font-size: 12px;
  font-weight: 500;
  color: rgba(0, 0, 0, 0.72);
  background: #f5f5f5;
  border-radius: 10px;
}

.dict-name-cell {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
}

.dict-name-cell__text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dict-disabled-tag {
  margin-right: 0;
  font-size: 11px;
  line-height: 16px;
  padding: 0 5px;
}

.dict-action-disabled {
  pointer-events: none;
  opacity: 0.45;
}

.dict-item-table {
  :deep(.ant-table-tbody > tr) {
    transition: background-color 0.15s ease, opacity 0.15s ease;
  }

  :deep(.dict-item-row--disabled > td) {
    background-color: #fafafa;
    color: rgba(0, 0, 0, 0.42);
  }

  :deep(.dict-item-row--disabled .dict-sort-badge) {
    color: rgba(0, 0, 0, 0.38);
    background: #efefef;
  }

  :deep(.dict-item-row--dragging > td) {
    opacity: 0.45;
    background-color: #e6f7ff !important;
  }

  :deep(.dict-item-row--drop-before > td) {
    box-shadow: inset 0 2px 0 0 #1890ff;
  }

  :deep(.dict-item-row--drop-after > td) {
    box-shadow: inset 0 -2px 0 0 #1890ff;
  }
}
</style>
