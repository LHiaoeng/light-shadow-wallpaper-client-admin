<template>
  <a-spin :spinning="loading">
    <div class="baidudisk-page">
      <a-card title="百度网盘授权状态">
        <template #extra>
          <a-space wrap>
            <a-button
              v-if="hasPermission('baidudisk:auth:manage')"
              type="primary"
              @click="handleAuthorize"
            >
              授权百度网盘
            </a-button>
            <a-button :href="BAIDU_WEB_RELEASES_URL" target="_blank" rel="noopener noreferrer">
              打开网页版目录
            </a-button>
            <a-button v-if="hasPermission('baidudisk:auth:manage')" @click="loadOverview">
              刷新状态
            </a-button>
            <a-button
              v-if="hasPermission('baidudisk:auth:manage') && tokenInfo?.status === 'enabled'"
              @click="handleRefreshToken"
            >
              刷新 Token
            </a-button>
          </a-space>
        </template>

        <a-alert
          v-if="!tokenInfo"
          type="warning"
          show-icon
          message="当前系统用户尚未绑定百度网盘授权"
        />

        <a-descriptions v-else bordered :column="descriptionColumn">
          <a-descriptions-item label="系统用户ID">
            {{ tokenInfo.sysUserId || '-' }}
          </a-descriptions-item>
          <a-descriptions-item label="授权状态">
            <a-tag :color="tokenStatusColor">
              {{ tokenInfo.status || '-' }}
            </a-tag>
          </a-descriptions-item>
          <a-descriptions-item label="百度账号">
            {{ tokenInfo.baiduName || '-' }}
          </a-descriptions-item>
          <a-descriptions-item label="网盘昵称">
            {{ tokenInfo.netdiskName || '-' }}
          </a-descriptions-item>
          <a-descriptions-item label="百度 UK">
            {{ tokenInfo.uk ?? '-' }}
          </a-descriptions-item>
          <a-descriptions-item label="会员等级">
            {{ vipTypeLabel }}
          </a-descriptions-item>
          <a-descriptions-item label="应用归档目录">
            <code>/apps/面包集壁纸/releases/windows-x64/</code>
          </a-descriptions-item>
          <a-descriptions-item label="过期时间">
            {{ tokenInfo.expireTime || '-' }}
          </a-descriptions-item>
          <a-descriptions-item label="最近刷新">
            {{ tokenInfo.lastRefreshTime || '-' }}
          </a-descriptions-item>
          <a-descriptions-item label="最近更新">
            {{ tokenInfo.updateTime || '-' }}
          </a-descriptions-item>
        </a-descriptions>
      </a-card>

      <a-card title="联调与合规说明">
        <a-alert
          type="info"
          show-icon
          message="授权完成后若未自动刷新，请回到本页面手动点击「刷新状态」核对最新授权结果。"
          description="个人开放平台仅使用官方三步分片上传接口归档到 /apps/面包集壁纸/releases/windows-x64/v{版本}/；发版分享链接请在百度网盘官方界面创建后，前往「Windows 发版控制台」回填发布。"
        />
      </a-card>

      <a-card title="授权权限（Scope）">
        <a-alert
          v-if="tokenInfo && missingScopes.length > 0"
          class="scope-alert"
          type="warning"
          show-icon
          message="百度网盘授权权限不完整，请确认开放平台已勾选 basic、netdisk 权限后重新授权。"
        />
        <a-space wrap>
          <a-tooltip v-for="scope in requiredScopes" :key="scope" :title="scope">
            <a-tag :color="grantedScopes.includes(scope) ? 'green' : 'red'">
              {{ scopeLabel(scope) }}
            </a-tag>
          </a-tooltip>
        </a-space>
      </a-card>
    </div>
  </a-spin>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { message } from 'ant-design-vue'
import { useAuthorize } from '@/hooks/permission'
import { doRequest } from '@/utils/axios/request'
import {
  getBaiduDiskAuthorizeUrl,
  getBaiduDiskTokenInfo,
  refreshBaiduDiskToken
} from '@/api/baidudisk/auth'
import type { BaiduDiskTokenInfo } from '@/api/baidudisk/auth/types'
import { BAIDU_WEB_RELEASES_URL } from '@/views/windows-release/shareParser'

defineOptions({ name: 'BaiduDiskPage' })

const { hasPermission } = useAuthorize()
const loading = ref(false)
const tokenInfo = ref<BaiduDiskTokenInfo | null>(null)

const requiredScopes = ['basic', 'netdisk']
const scopeLabels: Record<string, string> = {
  basic: '用户基本信息',
  netdisk: '网盘文件读写'
}
const descriptionColumn = { xs: 1, sm: 1, md: 2, lg: 2, xl: 2, xxl: 2 }

function scopeLabel(scope: string) {
  const name = scopeLabels[scope]
  return name ? `${name} (${scope})` : scope
}

const tokenStatusColor = computed(() => {
  if (tokenInfo.value?.status === 'enabled') {
    return 'green'
  }
  if (tokenInfo.value?.status === 'expired' || tokenInfo.value?.status === 'revoked') {
    return 'red'
  }
  return 'orange'
})

const vipTypeLabel = computed(() => {
  const vipType = tokenInfo.value?.vipType
  if (vipType === 2) {
    return '超级会员 (SVIP)'
  }
  if (vipType === 1) {
    return '普通会员 (VIP)'
  }
  if (vipType === 0) {
    return '普通用户'
  }
  return '-'
})

const grantedScopes = computed(() => {
  if (!tokenInfo.value?.scope) {
    return []
  }
  return tokenInfo.value.scope.split(/[,\s]+/).filter(Boolean)
})

const missingScopes = computed(() =>
  requiredScopes.filter(scope => !grantedScopes.value.includes(scope))
)

const loadOverview = async () => {
  if (!hasPermission('baidudisk:auth:manage')) {
    return
  }
  loading.value = true
  try {
    const res = await getBaiduDiskTokenInfo()
    tokenInfo.value = res.data || null
  } finally {
    loading.value = false
  }
}

const handleAuthorize = async () => {
  const res = await getBaiduDiskAuthorizeUrl()
  const authorizeUrl = res.data?.authorizeUrl
  if (!authorizeUrl) {
    message.error('获取百度网盘授权地址失败')
    return
  }
  window.open(authorizeUrl, '_blank')
  message.info('授权完成后请回到本页面，点击「刷新状态」')
}

const handleRefreshToken = () => {
  doRequest(refreshBaiduDiskToken(), {
    successMessage: '刷新成功！',
    onSuccess: () => loadOverview()
  })
}

const handleAuthMessage = (event: MessageEvent) => {
  if (event.data?.type !== 'BAIDUDISK_AUTH_CALLBACK') {
    return
  }
  if (event.data?.success) {
    message.success('百度网盘授权成功，正在刷新状态')
  }
  loadOverview()
}

onMounted(() => {
  window.addEventListener('message', handleAuthMessage)
  loadOverview()
})

onBeforeUnmount(() => {
  window.removeEventListener('message', handleAuthMessage)
})
</script>

<style lang="less" scoped>
.baidudisk-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.scope-alert {
  margin-bottom: 12px;
}
</style>
