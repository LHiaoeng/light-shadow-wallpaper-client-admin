<template>
  <a-row :gutter="16" class="tag-manage-layout">
    <a-col :xs="24" :lg="7" :xl="6">
      <a-card
        :bordered="false"
        title="标签分组"
        :body-style="{ padding: '12px' }"
        class="group-panel"
      >
        <template #extra>
          <a-button
            v-if="hasPermission('system:tag:add')"
            type="link"
            size="small"
            @click="groupModalRef?.open()"
          >
            <PlusOutlined /> 新增分组
          </a-button>
        </template>

        <a-spin :spinning="groupLoading">
          <div
            class="group-item"
            :class="{ active: selectedGroupId == null }"
            @click="selectGroup(undefined)"
          >
            <div class="group-item-main">
              <span class="group-item-name">全部分组</span>
              <span class="group-item-count">{{ totalTagCount }}</span>
            </div>
          </div>

          <div
            v-for="group in groups"
            :key="group.id"
            class="group-item"
            :class="{ active: selectedGroupId === group.id }"
            @click="selectGroup(group.id)"
          >
            <div class="group-item-main">
              <span class="group-item-name">
                {{ group.name }}
                <a-tag v-if="!group.enabled" color="default" class="mini-tag">停用</a-tag>
              </span>
              <span class="group-item-count">{{ group.tagCount }}</span>
            </div>
            <div class="group-item-meta">
              <div class="group-scope-tags">
                <a-tag v-if="group.global" color="blue" class="mini-tag">全局通用</a-tag>
                <a-tag v-for="biz in group.bizTypes" :key="biz" color="geekblue" class="mini-tag">
                  {{ bizTypeName(biz) }}
                </a-tag>
              </div>
              <div class="group-item-actions" @click.stop>
                <a-tooltip v-if="hasPermission('system:tag:edit')" title="编辑分组">
                  <a-button type="text" size="small" @click="groupModalRef?.open(group)">
                    <EditOutlined />
                  </a-button>
                </a-tooltip>
                <template v-if="hasPermission('system:tag:del')">
                  <a-tooltip v-if="group.tagCount > 0" title="分组下仍有标签，请先移除或删除标签">
                    <a-button type="text" size="small" disabled>
                      <DeleteOutlined />
                    </a-button>
                  </a-tooltip>
                  <a-popconfirm
                    v-else
                    :title="'确认删除分组「' + group.name + '」？'"
                    @confirm="handleDeleteGroup(group)"
                  >
                    <a-button type="text" size="small" danger>
                      <DeleteOutlined />
                    </a-button>
                  </a-popconfirm>
                </template>
              </div>
            </div>
          </div>

          <a-empty
            v-if="!groupLoading && !groups.length"
            description="暂无标签分组"
            :image="Empty.PRESENTED_IMAGE_SIMPLE"
          />
        </a-spin>
      </a-card>
    </a-col>

    <a-col :xs="24" :lg="17" :xl="18">
      <a-card :bordered="false" style="margin-bottom: 16px" :body-style="{ paddingBottom: 0 }">
        <a-form :model="searchForm" :label-col="{ flex: '72px' }" @finish="handleSearch">
          <a-row :gutter="16">
            <a-col :xs="24" :md="12" :xl="7">
              <a-form-item label="标签名">
                <a-input v-model:value="searchForm.name" allow-clear placeholder="输入标签名称" />
              </a-form-item>
            </a-col>
            <a-col :xs="24" :md="12" :xl="7">
              <a-form-item label="适用模块">
                <dict-select
                  v-model:value="searchForm.bizType"
                  dict-code="sys_tag_biz_type"
                  allow-clear
                  placeholder="全部模块"
                />
              </a-form-item>
            </a-col>
            <a-col :xs="24" :md="12" :xl="5">
              <a-form-item label="状态">
                <a-select v-model:value="searchForm.enabled" allow-clear placeholder="全部状态">
                  <a-select-option :value="true">启用</a-select-option>
                  <a-select-option :value="false">停用</a-select-option>
                </a-select>
              </a-form-item>
            </a-col>
            <a-col :xs="24" :md="12" :xl="5" class="search-actions-col">
              <search-actions
                :loading="tableRef?.loading"
                @search="handleSearch"
                @reset="handleReset"
              />
            </a-col>
          </a-row>
        </a-form>
      </a-card>

      <pro-table
        ref="tableRef"
        :header-title="tableTitle"
        row-key="id"
        :columns="columns"
        :request="tableRequest"
        :scroll="{ x: 980 }"
      >
        <template #toolBarRender>
          <new-button
            v-if="hasPermission('system:tag:add')"
            :disabled="!groups.length"
            @click="tagModalRef?.open(undefined, selectedGroupId)"
          />
        </template>

        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'name'">
            <a-tag :color="record.color || 'default'" style="margin-right: 0">
              {{ record.name }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'groupName'">
            <span>{{ record.groupName }}</span>
            <a-tag
              v-if="!record.groupEnabled"
              color="default"
              class="mini-tag"
              style="margin-left: 6px"
            >
              停用
            </a-tag>
          </template>
          <template v-else-if="column.key === 'scope'">
            <a-tag v-if="!record.groupBizTypes?.length" color="blue" class="mini-tag">
              全局通用
            </a-tag>
            <template v-else>
              <a-tag
                v-for="biz in record.groupBizTypes"
                :key="biz"
                color="geekblue"
                class="mini-tag"
              >
                {{ bizTypeName(biz) }}
              </a-tag>
            </template>
          </template>
          <template v-else-if="column.key === 'bindingCount'">
            <a-tag v-if="record.bindingCount > 0" color="processing">
              {{ record.bindingCount }}
            </a-tag>
            <span v-else class="muted-text">0</span>
          </template>
          <template v-else-if="column.key === 'enabled'">
            <a-badge
              :status="record.enabled ? 'success' : 'default'"
              :text="record.enabled ? '启用' : '停用'"
            />
          </template>
          <operation-group v-else-if="column.key === 'operate'">
            <a v-if="hasPermission('system:tag:edit')" @click="tagModalRef?.open(record)">编辑</a>
            <template v-if="hasPermission('system:tag:del')">
              <a-tooltip
                v-if="record.bindingCount > 0"
                title="已被业务数据引用，请先解除绑定或改为停用"
              >
                <span class="disabled-link">删除</span>
              </a-tooltip>
              <delete-text-button v-else @confirm="handleDeleteTag(record)" />
            </template>
          </operation-group>
        </template>
      </pro-table>
    </a-col>
  </a-row>

  <tag-group-form-modal ref="groupModalRef" @submit-success="handleGroupChanged" />
  <sys-tag-form-modal ref="tagModalRef" :groups="groups" @submit-success="handleTagChanged" />
</template>

<script setup lang="ts">
import { Empty } from 'ant-design-vue'
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons-vue'
import ProTable, { type ProColumns, type ProTableInstanceExpose, type TableRequest } from '#/table'
import { NewButton, DeleteTextButton } from '@/components/Button'
import { DictSelect } from '@/components/Dict'
import { useDict } from '@/components/Dict/use-dict'
import { OperationGroup } from '@/components/Operation'
import { useAuthorize } from '@/hooks/permission'
import { doRequest } from '@/utils/axios/request'
import { mergePageParam } from '@/utils/page-utils'
import { deleteTag, deleteTagGroup, listTagGroups, pageTags } from '@/api/system/tag'
import type { SysTagGroupVO, SysTagQuery, SysTagVO } from '@/api/system/tag/types'
import TagGroupFormModal from './TagGroupFormModal.vue'
import SysTagFormModal from './SysTagFormModal.vue'

defineOptions({ name: 'SysTagPage' })

const { hasPermission } = useAuthorize()
const bizTypeDictItems = useDict({ dictCode: 'sys_tag_biz_type' })

const groups = ref<SysTagGroupVO[]>([])
const groupLoading = ref(false)
const selectedGroupId = ref<number>()
const tableRef = ref<ProTableInstanceExpose>()
const groupModalRef = ref<InstanceType<typeof TagGroupFormModal>>()
const tagModalRef = ref<InstanceType<typeof SysTagFormModal>>()

const searchForm = ref<SysTagQuery>({})
let appliedQuery: SysTagQuery = {}

const totalTagCount = computed(() => groups.value.reduce((sum, item) => sum + item.tagCount, 0))

const tableTitle = computed(() => {
  if (selectedGroupId.value == null) return '全部标签'
  const current = groups.value.find(g => g.id === selectedGroupId.value)
  return current ? `标签列表 · ${current.name}` : '标签列表'
})

function bizTypeName(code: string): string {
  const matched = bizTypeDictItems.value.find(item => String(item.value) === code)
  return matched ? matched.name : code
}

function loadGroups() {
  groupLoading.value = true
  doRequest(listTagGroups(), {
    onSuccess: ({ data }) => {
      groups.value = data || []
      if (
        selectedGroupId.value != null &&
        !groups.value.some(g => g.id === selectedGroupId.value)
      ) {
        selectedGroupId.value = undefined
      }
    },
    onFinally: () => {
      groupLoading.value = false
    }
  })
}

onMounted(loadGroups)

const tableRequest: TableRequest = (params, sorter, filter) =>
  pageTags({
    ...mergePageParam(params, sorter, filter),
    ...appliedQuery,
    groupId: selectedGroupId.value
  })

function reloadTable(resetPageIndex = false) {
  tableRef.value?.actionRef?.reload(resetPageIndex)
}

function selectGroup(groupId?: number) {
  selectedGroupId.value = groupId
  reloadTable(true)
}

function handleSearch() {
  appliedQuery = { ...searchForm.value }
  reloadTable(true)
}

function handleReset() {
  searchForm.value = {}
  appliedQuery = {}
  reloadTable(true)
}

function handleGroupChanged() {
  loadGroups()
  reloadTable()
}

function handleTagChanged() {
  loadGroups()
  reloadTable()
}

function handleDeleteGroup(group: SysTagGroupVO) {
  doRequest(deleteTagGroup(group.id), {
    successMessage: '分组已删除',
    onSuccess: () => {
      if (selectedGroupId.value === group.id) {
        selectedGroupId.value = undefined
      }
      loadGroups()
      reloadTable(true)
    }
  })
}

function handleDeleteTag(tag: SysTagVO) {
  doRequest(deleteTag(tag.id), {
    successMessage: '标签已删除',
    onSuccess: () => {
      loadGroups()
      reloadTable()
    }
  })
}

const columns: ProColumns[] = [
  { title: '标签', key: 'name', width: 160 },
  { title: '所属分组', key: 'groupName', width: 150 },
  { title: '适用模块', key: 'scope', width: 170 },
  { title: '引用次数', key: 'bindingCount', width: 96, align: 'center' },
  { title: '排序', dataIndex: 'sortOrder', width: 76, align: 'center' },
  { title: '状态', key: 'enabled', width: 88 },
  { title: '备注', dataIndex: 'remarks', width: 180, ellipsis: true },
  { title: '更新时间', dataIndex: 'updateTime', width: 165 },
  { title: '操作', key: 'operate', fixed: 'right', width: 120 }
]
</script>

<style scoped lang="less">
.group-panel {
  margin-bottom: 16px;
}

.group-item {
  padding: 10px 12px;
  border-radius: 6px;
  cursor: pointer;
  margin-bottom: 6px;
  border: 1px solid transparent;
  transition: background-color 0.15s ease, border-color 0.15s ease;

  &:hover {
    background-color: #f5f7fa;
  }

  &.active {
    background-color: #e6f7ff;
    border-color: #91d5ff;
  }
}

.group-item-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.group-item-name {
  font-weight: 500;
  color: rgba(0, 0, 0, 0.85);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  word-break: break-all;
}

.group-item-count {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
  background: rgba(0, 0, 0, 0.05);
  border-radius: 10px;
  padding: 0 7px;
  line-height: 18px;
  flex-shrink: 0;
}

.group-item-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-top: 6px;
}

.group-scope-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.group-item-actions {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}

.mini-tag {
  margin-right: 0;
  font-size: 11px;
  line-height: 18px;
  padding: 0 5px;
}

.search-actions-col {
  margin-left: auto;
  text-align: right;
}

.muted-text {
  color: rgba(0, 0, 0, 0.35);
}

.disabled-link {
  color: rgba(0, 0, 0, 0.25);
  cursor: not-allowed;
}
</style>
