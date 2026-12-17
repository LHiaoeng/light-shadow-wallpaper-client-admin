<template>
  <a-drawer v-model:visible="visible" title="个人中心" :width="420" destroy-on-close>
    <a-space direction="vertical" :size="20" style="width: 100%">
      <a-space :size="16" align="center">
        <a-avatar :size="64" :src="avatarUrl">
          <template #icon><user-outlined /></template>
        </a-avatar>
        <div>
          <a-typography-title :level="5" style="margin-bottom: 4px">
            {{ userInfo?.nickname || userInfo?.username || '-' }}
          </a-typography-title>
          <a-typography-text type="secondary">
            @{{ userInfo?.username || '-' }}
          </a-typography-text>
        </div>
      </a-space>

      <a-descriptions bordered :column="1" size="small">
        <a-descriptions-item label="用户 ID">
          {{ userInfo?.userId ?? '-' }}
        </a-descriptions-item>
        <a-descriptions-item label="登录账号">
          {{ userInfo?.username || '-' }}
        </a-descriptions-item>
        <a-descriptions-item label="昵称">
          {{ userInfo?.nickname || '-' }}
        </a-descriptions-item>
        <a-descriptions-item label="角色">
          <a-space v-if="userInfo?.roleCodes?.length" :size="[4, 4]" wrap>
            <a-tag v-for="code in userInfo.roleCodes" :key="code">{{ code }}</a-tag>
          </a-space>
          <span v-else>-</span>
        </a-descriptions-item>
        <a-descriptions-item label="已授予权限">
          {{ userInfo?.permissions?.length ?? 0 }} 项
        </a-descriptions-item>
      </a-descriptions>

      <a-list item-layout="horizontal" bordered size="small">
        <a-list-item>
          <template #actions>
            <a-button type="link" size="small" :disabled="!userInfo" @click="openAvatarModal">
              更换头像
            </a-button>
          </template>
          <a-list-item-meta title="账户头像" description="裁剪并上传新的个人头像" />
        </a-list-item>

        <a-list-item v-if="canChangePassword">
          <template #actions>
            <a-button type="link" size="small" :disabled="!userInfo" @click="openPasswordModal">
              修改密码
            </a-button>
          </template>
          <a-list-item-meta title="登录密码" description="定期更新密码以保障账号安全" />
        </a-list-item>

        <a-list-item v-if="enableLayoutSetting">
          <template #actions>
            <a-button type="link" size="small" @click="openLayoutSettings">打开设置</a-button>
          </template>
          <a-list-item-meta title="界面与主题" description="调整主题色、导航布局与暗黑模式" />
        </a-list-item>
      </a-list>
    </a-space>
  </a-drawer>

  <cropper-modal ref="cropperModalRef" :upload-processor="uploadAvatarProcessor" />
  <change-password-modal ref="changePasswordModalRef" />
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { UserOutlined } from '@ant-design/icons-vue'
import { updateUserAvatar } from '@/api/system/user'
import CropperModal from '@/components/CropperModal/index.vue'
import type { FileObject } from '@/components/CropperModal/types'
import { enableLayoutSetting } from '@/config'
import { emitter } from '@/hooks/mitt'
import { useAuthorize } from '@/hooks/permission'
import { useUserStore } from '@/stores/user-store'
import { fileAbsoluteUrl } from '@/utils/file-utils'
import ChangePasswordModal from '@/views/system/user/ChangePasswordModal.vue'

const userStore = useUserStore()
const { hasPermission } = useAuthorize()

const visible = ref(false)
const cropperModalRef = ref<InstanceType<typeof CropperModal>>()
const changePasswordModalRef = ref<InstanceType<typeof ChangePasswordModal>>()

const userInfo = computed(() => userStore.userInfo)
const avatarUrl = computed(() =>
  userInfo.value?.avatar ? fileAbsoluteUrl(userInfo.value.avatar) : ''
)
const canChangePassword = computed(() => hasPermission('system:user:pass'))

const openAvatarModal = () => {
  if (!userInfo.value) return
  cropperModalRef.value?.open(avatarUrl.value)
}

const uploadAvatarProcessor = (fileObj: FileObject) => {
  const current = userInfo.value
  if (!current) {
    return Promise.reject(new Error('未获取到当前登录用户'))
  }
  return updateUserAvatar(current.userId, fileObj).then(res => {
    if (res.data && userStore.userInfo) {
      userStore.userInfo.avatar = res.data
    }
    return res
  })
}

const openPasswordModal = () => {
  if (!userInfo.value) return
  changePasswordModalRef.value?.open({
    userId: userInfo.value.userId,
    username: userInfo.value.username
  })
}

const openLayoutSettings = () => {
  visible.value = false
  emitter.emit('open-setting-drawer')
}

defineExpose({
  open() {
    visible.value = true
  }
})
</script>
