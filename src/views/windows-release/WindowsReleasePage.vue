<template>
  <a-spin :spinning="loading">
    <div class="windows-release-page">
      <!-- 发版三步流程指引 -->
      <a-card size="small">
        <a-steps :current="workflowStep" size="small">
          <a-step
            title="归档上传到网盘"
            description="流式计算 SHA-256 并分片上传至百度 / 阿里云盘"
          />
          <a-step
            title="回填分享链接并发布"
            description="在网盘官方页生成分享后原子写入 latest.json"
          />
          <a-step title="线上即时生效" description="官网下载页与客户端更新检查同步读取最新清单" />
        </a-steps>
      </a-card>

      <!-- 1. 当前线上版本与清单状态 -->
      <a-card title="当前线上版本与 latest.json 状态">
        <template #extra>
          <a-space wrap>
            <a-tag
              v-if="baiduAuthStatus !== 'unknown'"
              :color="baiduAuthStatus === 'enabled' ? 'green' : 'orange'"
            >
              百度网盘：{{ baiduAuthStatus === 'enabled' ? '已授权' : '未授权' }}
            </a-tag>
            <a-tag
              v-if="alipanAuthStatus !== 'unknown'"
              :color="alipanAuthStatus === 'enabled' ? 'green' : 'orange'"
            >
              阿里云盘：{{ alipanAuthStatus === 'enabled' ? '已授权' : '未授权' }}
            </a-tag>
            <a-button
              size="small"
              type="link"
              :href="BAIDU_WEB_RELEASES_URL"
              target="_blank"
              rel="noopener noreferrer"
            >
              百度网盘网页版
            </a-button>
            <a-button
              size="small"
              type="link"
              :href="ALIPAN_WEB_RELEASES_URL"
              target="_blank"
              rel="noopener noreferrer"
            >
              阿里云盘网页版
            </a-button>
            <a-button
              size="small"
              type="link"
              :href="WALLPAPER_OFFICIAL_SITE_URL"
              target="_blank"
              rel="noopener noreferrer"
            >
              进入官网
            </a-button>
            <a-button
              v-if="activeManifest"
              size="small"
              @click="
                copyText(
                  formatReleaseAnnouncement(activeManifest.version, activeManifest.changelog ?? '')
                )
              "
            >
              复制更新公告
            </a-button>
            <a-button @click="loadAll">刷新数据</a-button>
          </a-space>
        </template>

        <a-alert
          v-if="!currentData?.manifest && !currentData?.record"
          type="info"
          show-icon
          message="尚未发布任何 Windows 版本清单"
          description="请先完成下方「第一步：归档上传安装包到网盘」与「第二步：回填分享链接并发布 latest.json」，发布后官网下载页与客户端更新检查将即时生效。"
        />

        <template v-else>
          <a-descriptions bordered :column="descriptionColumn" size="small">
            <a-descriptions-item label="当前线上版本">
              <a-space wrap>
                <strong>{{
                  activeManifest?.version || currentData?.record?.version || '-'
                }}</strong>
                <a-tag color="green">{{ activeManifest?.architecture || 'x64' }}</a-tag>
                <a-tag :color="activeManifest?.primaryDownloadUrl ? 'blue' : 'orange'">
                  {{
                    activeManifest?.primaryDownloadUrl
                      ? '应用内直链已开启'
                      : '官网网盘分发（零流量）'
                  }}
                </a-tag>
              </a-space>
            </a-descriptions-item>
            <a-descriptions-item label="发布时间">
              {{ activeManifest?.publishedAt || currentData?.record?.publishedAt || '-' }}
            </a-descriptions-item>
            <a-descriptions-item label="安装包文件名">
              {{ activeManifest?.fileName || currentData?.record?.fileName || '-' }}
            </a-descriptions-item>
            <a-descriptions-item label="文件体积">
              {{ formatBytes(activeManifest?.fileSizeBytes ?? currentData?.record?.fileSizeBytes) }}
            </a-descriptions-item>
            <a-descriptions-item label="SHA-256 校验值" :span="2">
              <a-space wrap>
                <code class="hash-code">
                  {{ activeManifest?.sha256 || currentData?.record?.sha256 || '-' }}
                </code>
                <a-button
                  v-if="activeManifest?.sha256 || currentData?.record?.sha256"
                  size="small"
                  @click="copyText(activeManifest?.sha256 || currentData?.record?.sha256 || '')"
                >
                  复制
                </a-button>
              </a-space>
            </a-descriptions-item>
            <a-descriptions-item label="百度网盘归档路径">
              <code>{{ currentData?.record?.baiduArchivePath || '-' }}</code>
            </a-descriptions-item>
            <a-descriptions-item label="阿里云盘归档路径">
              <code>{{ currentData?.record?.alipanArchivePath || '-' }}</code>
            </a-descriptions-item>
            <a-descriptions-item label="公开分发镜像" :span="2">
              <a-space
                v-if="activeManifest?.mirrors?.length"
                direction="vertical"
                style="width: 100%"
              >
                <div
                  v-for="(mirror, idx) in activeManifest.mirrors"
                  :key="`${mirror.provider}-${idx}`"
                >
                  <a-tag color="geekblue">{{ mirror.label || mirror.provider }}</a-tag>
                  <a :href="mirror.url" target="_blank" rel="noopener noreferrer">
                    {{ mirror.url }}
                  </a>
                  <a-tag v-if="mirror.code" style="margin-left: 8px">
                    提取码：{{ mirror.code }}
                  </a-tag>
                  <a-tag v-if="mirror.format" style="margin-left: 4px">
                    {{ mirrorFormatLabel(mirror.format) }}
                  </a-tag>
                </div>
              </a-space>
              <span v-else>-</span>
            </a-descriptions-item>
          </a-descriptions>

          <a-collapse v-if="currentData?.manifest" class="manifest-preview" ghost>
            <a-collapse-panel key="manifest-json" header="查看线上磁盘 latest.json 原始内容">
              <pre class="json-pre">{{ formattedCurrentManifest }}</pre>
            </a-collapse-panel>
          </a-collapse>
        </template>
      </a-card>

      <!-- 2. 第一步：归档上传到网盘（含每家网盘独立实时进度卡片） -->
      <a-card v-if="hasPermission('windows:release:manage')" title="第一步 · 归档上传安装包到网盘">
        <a-form layout="vertical">
          <a-row :gutter="16">
            <a-col :xs="24" :md="8">
              <a-form-item label="版本号（4 段格式，如 2.2.3.0）" required>
                <a-input
                  v-model:value="archiveForm.version"
                  placeholder="例如 2.2.3.0（选择安装包后自动识别）"
                  allow-clear
                />
              </a-form-item>
            </a-col>
            <a-col :xs="24" :md="16">
              <a-form-item label="归档目标网盘">
                <a-checkbox-group v-model:value="archiveForm.targets" :options="targetOptions" />
              </a-form-item>
            </a-col>
          </a-row>

          <a-row :gutter="16">
            <a-col :xs="24" :md="12">
              <a-form-item label="Windows 64 位安装包（.exe）" required>
                <a-upload
                  :file-list="installerFileList"
                  :before-upload="handleBeforeInstallerUpload"
                  :max-count="1"
                  @remove="handleRemoveInstaller"
                >
                  <a-button>选择安装包（如 BreadJWallpaper_2.2.3.0_x64.exe）</a-button>
                </a-upload>
              </a-form-item>
            </a-col>
            <a-col :xs="24" :md="12">
              <a-form-item label="SHA256SUMS.txt（可选，留空由服务端自动计算并生成）">
                <a-upload
                  :file-list="sha256FileList"
                  :before-upload="handleBeforeSha256Upload"
                  :max-count="1"
                  @remove="handleRemoveSha256"
                >
                  <a-button>选择 SHA256SUMS.txt（可选）</a-button>
                </a-upload>
              </a-form-item>
            </a-col>
          </a-row>

          <div v-if="uploadingToServer || uploadPercent > 0" class="staging-progress-box">
            <div class="staging-progress-header">
              <span>阶段 1 · 上传安装包到服务端暂存并计算 SHA-256</span>
              <span class="hint-text">{{ uploadPercent }}%</span>
            </div>
            <a-progress :percent="uploadPercent" :status="uploadStatus" size="small" />
          </div>

          <a-alert
            v-if="archiveError"
            class="archive-result"
            type="error"
            show-icon
            :message="archiveError"
          />

          <a-space wrap>
            <a-button
              type="primary"
              :loading="uploadingToServer || isTaskRunning"
              @click="handleArchiveSubmit"
            >
              {{
                uploadingToServer
                  ? '正在上传到服务端...'
                  : isTaskRunning
                  ? '正在后台分片上传至网盘...'
                  : '上传归档到所选网盘'
              }}
            </a-button>
            <span class="hint-text">
              安装包暂存完成后立即转入后台分片上传，下方卡片实时展示每家网盘的分片进度与结果。
            </span>
          </a-space>
        </a-form>

        <!-- 各网盘实时归档状态卡片 -->
        <div v-if="archiveTask" class="task-panel">
          <div class="task-panel-header">
            <a-space wrap>
              <strong>阶段 2 · 网盘分片归档状态（v{{ archiveTask.version }}）</strong>
              <a-tag :color="taskStatusColor(archiveTask.status)">
                {{ taskStatusLabel(archiveTask.status) }}
              </a-tag>
              <span class="hint-text">
                {{ archiveTask.fileName }} · {{ formatBytes(archiveTask.fileSizeBytes) }}
              </span>
            </a-space>
            <a-space wrap>
              <a-button
                v-if="isTaskRunning"
                size="small"
                @click="pollArchiveTask(archiveTask.taskId)"
              >
                立即刷新进度
              </a-button>
              <a-button
                v-if="hasAnySucceededProvider"
                type="primary"
                size="small"
                @click="applyTaskToPublish"
              >
                一键带入第二步发布表单
              </a-button>
            </a-space>
          </div>

          <a-row :gutter="[16, 16]" class="provider-grid">
            <a-col v-for="item in archiveTask.providers" :key="item.provider" :xs="24" :md="12">
              <div class="provider-card" :class="`provider-card--${item.status}`">
                <div class="provider-card-head">
                  <a-space>
                    <strong>{{ item.label }}</strong>
                    <a-tag :color="providerStatusColor(item.status)">
                      {{ providerStatusLabel(item.status) }}
                    </a-tag>
                  </a-space>
                  <span class="hint-text">{{ item.phase || '-' }}</span>
                </div>

                <a-progress
                  :percent="item.percent"
                  :status="providerProgressStatus(item.status)"
                  size="small"
                />

                <div class="provider-card-meta">
                  <span v-if="item.currentFile">当前文件：{{ item.currentFile }}</span>
                  <span v-if="item.totalParts > 0">
                    分片：{{ item.uploadedParts }} / {{ item.totalParts }}
                  </span>
                  <span v-if="item.totalBytes > 0">
                    {{ formatBytes(item.uploadedBytes) }} / {{ formatBytes(item.totalBytes) }}
                  </span>
                </div>

                <div v-if="item.remotePath" class="provider-remote-path">
                  <code class="hash-code">{{ item.remotePath }}</code>
                  <a-space :size="4">
                    <a-button size="small" type="link" @click="copyText(item.remotePath)">
                      复制路径
                    </a-button>
                    <a-button
                      size="small"
                      type="link"
                      :href="buildCloudWebUrl(item.provider, item.remotePath)"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      打开网盘
                    </a-button>
                  </a-space>
                </div>

                <a-alert
                  v-if="item.status === 'failed' && item.errorMessage"
                  type="error"
                  show-icon
                  class="provider-error"
                  :message="item.errorMessage"
                >
                  <template #action>
                    <a-button
                      size="small"
                      danger
                      :disabled="uploadingToServer || isTaskRunning"
                      @click="retrySingleProvider(item.provider)"
                    >
                      仅重试该网盘
                    </a-button>
                  </template>
                </a-alert>
              </div>
            </a-col>
          </a-row>

          <div class="task-digest-bar">
            <a-space wrap>
              <span class="hint-text">实测 SHA-256：</span>
              <code class="hash-code">{{ archiveTask.sha256 }}</code>
              <a-button size="small" type="link" @click="copyText(archiveTask.sha256)">
                复制
              </a-button>
            </a-space>
            <div v-if="archiveTask.nextStepHint" class="hint-text">
              {{ archiveTask.nextStepHint }}
            </div>
          </div>
        </div>
      </a-card>

      <!-- 3. 第二步：回填网盘分享链接并发布 latest.json -->
      <a-card
        v-if="hasPermission('windows:release:manage')"
        title="第二步 · 回填分享链接并发布 latest.json"
      >
        <template #extra>
          <a-space wrap>
            <a-button
              size="small"
              :href="BAIDU_WEB_RELEASES_URL"
              target="_blank"
              rel="noopener noreferrer"
            >
              打开百度网盘创建分享
            </a-button>
            <a-button
              size="small"
              :href="ALIPAN_WEB_RELEASES_URL"
              target="_blank"
              rel="noopener noreferrer"
            >
              打开阿里云盘创建分享
            </a-button>
          </a-space>
        </template>

        <a-form layout="vertical">
          <a-row :gutter="16">
            <a-col :xs="24" :md="6">
              <a-form-item label="版本号（4 段）" required>
                <a-input v-model:value="publishForm.version" placeholder="例如 2.2.3.0" />
              </a-form-item>
            </a-col>
            <a-col :xs="24" :md="6">
              <a-form-item label="安装包文件名（已归档可留空继承）">
                <a-input
                  v-model:value="publishForm.fileName"
                  placeholder="BreadJWallpaper_2.2.3.0_x64.exe"
                />
              </a-form-item>
            </a-col>
            <a-col :xs="24" :md="6">
              <a-form-item label="文件字节数（已归档可留空继承）">
                <a-input-number
                  v-model:value="publishForm.fileSizeBytes"
                  :min="1"
                  style="width: 100%"
                  placeholder="字节数"
                />
              </a-form-item>
            </a-col>
            <a-col :xs="24" :md="6">
              <a-form-item label="SHA-256（已归档可留空继承）">
                <a-input v-model:value="publishForm.sha256" placeholder="64 位十六进制" />
              </a-form-item>
            </a-col>
          </a-row>

          <a-form-item label="智能识别分享文案（支持同时粘贴百度网盘 / 阿里云盘整段分享内容）">
            <div class="share-parser-box">
              <a-textarea
                v-model:value="sharePasteText"
                :rows="3"
                placeholder="直接粘贴网盘复制的分享文案（可一次粘贴百度 + 阿里两段），自动提取链接、提取码并填入下方渠道"
                @paste="handleShareBoxPaste"
              />
              <div class="share-parser-actions">
                <a-space wrap>
                  <a-button type="primary" ghost size="small" @click="handleParseShareText()">
                    识别并填充
                  </a-button>
                  <a-button v-if="sharePasteText" size="small" @click="sharePasteText = ''">
                    清空
                  </a-button>
                </a-space>
                <span class="hint-text">粘贴后自动识别，也可直接粘贴整段文案到下方链接输入框</span>
              </div>
            </div>
          </a-form-item>

          <a-form-item label="网盘分享镜像（mirrors）">
            <div class="mirror-list">
              <div v-for="(mirror, index) in publishForm.mirrors" :key="index" class="mirror-row">
                <a-select
                  v-model:value="mirror.provider"
                  style="width: 130px"
                  @change="onMirrorProviderChange(mirror)"
                >
                  <a-select-option value="baidu">百度网盘</a-select-option>
                  <a-select-option value="alipan">阿里云盘</a-select-option>
                </a-select>
                <a-input v-model:value="mirror.label" style="width: 120px" placeholder="展示名称" />
                <a-input
                  v-model:value="mirror.url"
                  style="flex: 1; min-width: 240px"
                  placeholder="https://pan.baidu.com/s/... 或 https://www.alipan.com/s/..."
                  @paste="event => handleMirrorUrlPaste(event, mirror)"
                />
                <a-input
                  v-model:value="mirror.code"
                  style="width: 110px"
                  placeholder="提取码(可选)"
                />
                <a-select v-model:value="mirror.format" style="width: 100px">
                  <a-select-option value="folder">文件夹</a-select-option>
                  <a-select-option value="exe">.exe</a-select-option>
                  <a-select-option value="zip">.zip</a-select-option>
                </a-select>
                <a-input
                  v-model:value="mirror.note"
                  style="width: 160px"
                  placeholder="备注(可选)"
                />
                <a-button danger type="link" @click="removeMirror(index)">删除</a-button>
              </div>
              <a-space wrap>
                <a-button type="dashed" @click="addMirror">新增镜像渠道</a-button>
                <a-button
                  v-if="activeManifest?.mirrors?.length"
                  type="link"
                  @click="reuseCurrentMirrors"
                >
                  沿用当前线上网盘链接
                </a-button>
              </a-space>
            </div>
          </a-form-item>

          <a-form-item label="版本更新日志（changelog）">
            <a-space wrap class="changelog-actions">
              <a-button size="small" :loading="fetchingChangelog" @click="handleFetchChangelog">
                从仓库拉取
              </a-button>
              <a-button size="small" @click="changelogFileInputRef?.click()">导入文件</a-button>
              <a-button
                size="small"
                :disabled="!hasValidChangelogTargetVersion"
                @click="handleCopyAnnouncement"
              >
                复制更新公告
              </a-button>
            </a-space>
            <input
              ref="changelogFileInputRef"
              type="file"
              accept=".txt,.md,text/plain,text/markdown"
              hidden
              @change="handleImportChangelog"
            />
            <a-textarea
              v-model:value="publishForm.changelog"
              :rows="4"
              placeholder="简要说明本次版本更新内容，将同时写入 latest.json"
            />
          </a-form-item>

          <a-collapse ghost class="advanced-collapse">
            <a-collapse-panel key="advanced" header="高级选项（默认留空即采用零流量官网网盘分发）">
              <a-row :gutter="16">
                <a-col :xs="24" :md="8">
                  <a-form-item label="应用内主直链 primaryDownloadUrl（留空输出 null）">
                    <a-input
                      v-model:value="publishForm.primaryDownloadUrl"
                      placeholder="留空表示不开启应用内直链"
                      allow-clear
                    />
                  </a-form-item>
                </a-col>
                <a-col :xs="24" :md="8">
                  <a-form-item label="备用直链 fallbackDownloadUrl（留空输出 null）">
                    <a-input
                      v-model:value="publishForm.fallbackDownloadUrl"
                      placeholder="可选"
                      allow-clear
                    />
                  </a-form-item>
                </a-col>
                <a-col :xs="24" :md="8">
                  <a-form-item label="GitHub Release 页面（留空自动推导）">
                    <a-input
                      v-model:value="publishForm.githubReleaseUrl"
                      placeholder="留空自动生成 tag 链接"
                      allow-clear
                    />
                  </a-form-item>
                </a-col>
              </a-row>
            </a-collapse-panel>
          </a-collapse>

          <a-space style="margin-top: 12px">
            <a-popconfirm
              title="确认发布到线上 latest.json？发布后客户端与官网下载页将即时生效。"
              ok-text="确认发布"
              cancel-text="取消"
              @confirm="() => void handlePublishSubmit()"
            >
              <a-button type="primary" :loading="publishing">发布 latest.json</a-button>
            </a-popconfirm>
            <a-button @click="resetPublishForm">重置表单</a-button>
          </a-space>
        </a-form>
      </a-card>

      <!-- 4. 历史版本与一键回滚 -->
      <a-card title="历史发版记录与一键回滚">
        <template #extra>
          <a-button
            size="small"
            type="link"
            :href="WALLPAPER_OFFICIAL_SITE_URL"
            target="_blank"
            rel="noopener noreferrer"
          >
            进入官网
          </a-button>
        </template>
        <a-table
          :data-source="releaseList"
          :columns="columns"
          :pagination="{ pageSize: 10 }"
          row-key="version"
          size="middle"
          :scroll="{ x: 960 }"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'version'">
              <a-space>
                <strong>{{ record.version }}</strong>
                <a-tag v-if="record.isCurrent" color="green">线上当前</a-tag>
              </a-space>
            </template>
            <template v-else-if="column.key === 'status'">
              <a-tag :color="releaseStatusColor(record.status)">
                {{ record.status || '-' }}
              </a-tag>
            </template>
            <template v-else-if="column.key === 'file'">
              <div>{{ record.fileName || '-' }}</div>
              <div class="sub-text">{{ formatBytes(record.fileSizeBytes) }}</div>
            </template>
            <template v-else-if="column.key === 'sha256'">
              <a-space v-if="record.sha256">
                <code>{{ record.sha256.slice(0, 12) }}...</code>
                <a-button size="small" type="link" @click="copyText(record.sha256)">复制</a-button>
              </a-space>
              <span v-else>-</span>
            </template>
            <template v-else-if="column.key === 'archives'">
              <a-space wrap>
                <a-tag :color="record.baiduArchivePath ? 'blue' : 'default'">
                  百度：{{ record.baiduArchivePath ? '已归档' : '未归档' }}
                </a-tag>
                <a-tag :color="record.alipanArchivePath ? 'cyan' : 'default'">
                  阿里：{{ record.alipanArchivePath ? '已归档' : '未归档' }}
                </a-tag>
              </a-space>
            </template>
            <template v-else-if="column.key === 'action'">
              <a-space>
                <a-button
                  v-if="hasPermission('windows:release:manage')"
                  type="link"
                  size="small"
                  @click="fillPublishFromRecord(record)"
                >
                  带入发布
                </a-button>
                <a-button
                  v-if="
                    hasPermission('windows:release:manage') && !record.isCurrent && record.sha256
                  "
                  type="link"
                  danger
                  size="small"
                  @click="openRollbackModal(record.version)"
                >
                  回滚到此版
                </a-button>
              </a-space>
            </template>
          </template>
        </a-table>
      </a-card>

      <!-- 回滚确认弹窗 -->
      <a-modal
        v-model:visible="rollbackModalVisible"
        title="确认回滚 Windows 线上版本"
        :confirm-loading="rollingBack"
        ok-text="确认回滚"
        ok-type="danger"
        cancel-text="取消"
        @ok="handleConfirmRollback"
      >
        <p>
          即将把线上 <code>latest.json</code> 立即回滚至版本
          <strong>{{ rollbackTargetVersion }}</strong>
          ，客户端与官网下载页将同步切换。
        </p>
        <a-checkbox v-model:checked="rollbackDisableDirectUrl">
          同时清空目标版本的 <code>primaryDownloadUrl</code>（强制切回官网网盘分发）
        </a-checkbox>
      </a-modal>
    </div>
  </a-spin>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { message, Modal } from 'ant-design-vue'
import type { UploadProps } from 'ant-design-vue'
import { useAuthorize } from '@/hooks/permission'
import { getAdriveTokenInfo } from '@/api/adrive/auth'
import { getBaiduDiskTokenInfo } from '@/api/baidudisk/auth'
import {
  getCurrentWindowsRelease,
  getLatestWindowsReleaseArchiveTask,
  getWindowsReleaseArchiveTask,
  getWindowsReleaseChangelog,
  listWindowsReleases,
  publishWindowsRelease,
  rollbackWindowsRelease,
  startWindowsReleaseArchiveTask
} from '@/api/windows-release'
import type {
  ReleaseMirror,
  WindowsReleaseArchiveTask,
  WindowsReleaseCurrent,
  WindowsReleasePublishRequest,
  WindowsReleaseRecord
} from '@/api/windows-release/types'
import {
  ALIPAN_WEB_RELEASES_URL,
  BAIDU_WEB_RELEASES_URL,
  MAX_CHANGELOG_FILE_BYTES,
  WALLPAPER_OFFICIAL_SITE_URL,
  buildCloudWebUrl,
  formatReleaseAnnouncement,
  parseChangelogFileContent,
  parseCloudShareText
} from './shareParser'
import type { ParsedCloudShare } from './shareParser'

defineOptions({ name: 'WindowsReleasePage' })

const { hasPermission } = useAuthorize()
const loading = ref(false)
const uploadingToServer = ref(false)
const publishing = ref(false)
const rollingBack = ref(false)
const uploadPercent = ref(0)
const uploadStatus = ref<'normal' | 'active' | 'success' | 'exception'>('normal')
const archiveError = ref('')
const sharePasteText = ref('')
const fetchingChangelog = ref(false)
const changelogFileInputRef = ref<HTMLInputElement | null>(null)
let changelogRequestSeq = 0

const baiduAuthStatus = ref<'unknown' | 'enabled' | 'unbound'>('unknown')
const alipanAuthStatus = ref<'unknown' | 'enabled' | 'unbound'>('unknown')
const currentData = ref<WindowsReleaseCurrent | null>(null)
const releaseList = ref<WindowsReleaseRecord[]>([])
const archiveTask = ref<WindowsReleaseArchiveTask | null>(null)
let pollTimer: number | null = null

const installerFile = ref<File | null>(null)
const sha256File = ref<File | null>(null)
const installerFileList = ref<NonNullable<UploadProps['fileList']>>([])
const sha256FileList = ref<NonNullable<UploadProps['fileList']>>([])

const rollbackModalVisible = ref(false)
const rollbackTargetVersion = ref('')
const rollbackDisableDirectUrl = ref(false)

const descriptionColumn = { xs: 1, sm: 1, md: 2, lg: 2, xl: 2, xxl: 2 }
const targetOptions = [
  { label: '百度网盘', value: 'baidu' },
  { label: '阿里云盘', value: 'alipan' }
]

const columns = [
  { title: '版本号', key: 'version', width: 170 },
  { title: '状态', key: 'status', width: 110 },
  { title: '安装包', key: 'file', width: 240 },
  { title: 'SHA-256', key: 'sha256', width: 160 },
  { title: '网盘归档', key: 'archives', width: 210 },
  { title: '发布时间', dataIndex: 'publishedAt', key: 'publishedAt', width: 190 },
  { title: '操作', key: 'action', fixed: 'right' as const, width: 160 }
]

const archiveForm = reactive({
  version: '',
  targets: ['baidu', 'alipan'] as string[]
})

function createDefaultMirrors(): ReleaseMirror[] {
  return [
    { provider: 'baidu', label: '百度网盘', url: '', code: '', format: 'folder', note: '' },
    { provider: 'alipan', label: '阿里云盘', url: '', code: '', format: 'folder', note: '' }
  ]
}

const publishForm = reactive({
  version: '',
  fileName: '',
  fileSizeBytes: null as number | null,
  sha256: '',
  primaryDownloadUrl: '',
  fallbackDownloadUrl: '',
  githubReleaseUrl: '',
  changelog: '',
  mirrors: createDefaultMirrors()
})

const activeManifest = computed(() => currentData.value?.manifest || null)
const changelogTargetVersion = computed(
  () => publishForm.version.trim() || archiveForm.version.trim() || archiveTask.value?.version || ''
)
const hasValidChangelogTargetVersion = computed(() =>
  /^\d+\.\d+\.\d+\.\d+$/.test(changelogTargetVersion.value)
)

const formattedCurrentManifest = computed(() =>
  currentData.value?.manifest ? JSON.stringify(currentData.value.manifest, null, 2) : ''
)

const isTaskRunning = computed(() => archiveTask.value?.status === 'running')

const hasAnySucceededProvider = computed(() =>
  Boolean(archiveTask.value?.providers?.some(p => p.status === 'succeeded'))
)

const workflowStep = computed(() => {
  if (currentData.value?.manifest) {
    return isTaskRunning.value ? 0 : hasAnySucceededProvider.value ? 1 : 2
  }
  return hasAnySucceededProvider.value ? 1 : 0
})

const stopPolling = () => {
  if (pollTimer !== null) {
    window.clearTimeout(pollTimer)
    pollTimer = null
  }
}

const pollArchiveTask = async (taskId: string) => {
  stopPolling()
  try {
    const res = await getWindowsReleaseArchiveTask(taskId)
    const task = res.data
    if (!task) {
      return
    }
    archiveTask.value = task
    if (task.status === 'running') {
      pollTimer = window.setTimeout(() => {
        void pollArchiveTask(taskId)
      }, 1500)
    } else {
      if (task.status === 'succeeded') {
        message.success(`版本 ${task.version} 已全部归档完成`)
      } else if (task.status === 'partial_failed') {
        message.warning(`版本 ${task.version} 部分网盘归档成功，失败项可单独重试`)
      } else {
        message.error(`版本 ${task.version} 网盘归档失败，请查看各网盘错误详情`)
      }
      await loadAll()
    }
  } catch {
    pollTimer = window.setTimeout(() => {
      void pollArchiveTask(taskId)
    }, 3000)
  }
}

const loadAuthBadges = async () => {
  const tasks: Promise<void>[] = []
  if (hasPermission('baidudisk:auth:manage')) {
    tasks.push(
      getBaiduDiskTokenInfo()
        .then(res => {
          baiduAuthStatus.value = res.data?.status === 'enabled' ? 'enabled' : 'unbound'
        })
        .catch(() => {
          baiduAuthStatus.value = 'unbound'
        })
    )
  }
  if (hasPermission('adrive:auth:manage')) {
    tasks.push(
      getAdriveTokenInfo()
        .then(res => {
          alipanAuthStatus.value = res.data?.status === 'enabled' ? 'enabled' : 'unbound'
        })
        .catch(() => {
          alipanAuthStatus.value = 'unbound'
        })
    )
  }
  await Promise.all(tasks)
}

const loadAll = async () => {
  loading.value = true
  try {
    const tasks: Promise<unknown>[] = [loadAuthBadges()]
    if (hasPermission('windows:release:read')) {
      tasks.push(
        getCurrentWindowsRelease().then(res => {
          currentData.value = res.data || null
        }),
        listWindowsReleases().then(res => {
          releaseList.value = res.data || []
        }),
        getLatestWindowsReleaseArchiveTask()
          .then(res => {
            if (res.data) {
              archiveTask.value = res.data
              if (res.data.status === 'running') {
                pollTimer = window.setTimeout(() => {
                  void pollArchiveTask(res.data!.taskId)
                }, 1500)
              }
            }
          })
          .catch(() => {
            // ignore when no task exists
          })
      )
    }
    await Promise.allSettled(tasks)
  } finally {
    loading.value = false
  }
}

const handleBeforeInstallerUpload: UploadProps['beforeUpload'] = file => {
  installerFile.value = file as unknown as File
  installerFileList.value = [file]
  if (!archiveForm.version) {
    const matched = file.name.match(/(\d+\.\d+\.\d+\.\d+)/)
    if (matched) {
      archiveForm.version = matched[1]
    }
  }
  return false
}

const handleRemoveInstaller = () => {
  installerFile.value = null
  installerFileList.value = []
}

const handleBeforeSha256Upload: UploadProps['beforeUpload'] = file => {
  sha256File.value = file as unknown as File
  sha256FileList.value = [file]
  return false
}

const handleRemoveSha256 = () => {
  sha256File.value = null
  sha256FileList.value = []
}

const handleArchiveSubmit = async () => {
  const version = archiveForm.version.trim()
  if (!/^\d+\.\d+\.\d+\.\d+$/.test(version)) {
    message.warning('请输入 4 段版本号，例如 2.2.3.0')
    return
  }
  if (!installerFile.value) {
    message.warning('请先选择 Windows 安装包文件')
    return
  }
  if (archiveForm.targets.length === 0) {
    message.warning('请至少选择一个归档目标网盘')
    return
  }

  const formData = new FormData()
  formData.append('version', version)
  formData.append('installer', installerFile.value)
  if (sha256File.value) {
    formData.append('sha256Sums', sha256File.value)
  }
  archiveForm.targets.forEach(target => {
    formData.append('targets', target)
  })

  stopPolling()
  uploadingToServer.value = true
  uploadPercent.value = 0
  uploadStatus.value = 'active'
  archiveError.value = ''
  try {
    const res = await startWindowsReleaseArchiveTask(formData, event => {
      if (event.total && event.total > 0) {
        uploadPercent.value = Math.min(99, Math.round((event.loaded * 100) / event.total))
      }
    })
    if (!res?.data) {
      uploadStatus.value = 'exception'
      archiveError.value = res?.message || '启动网盘归档任务失败'
      return
    }
    uploadPercent.value = 100
    uploadStatus.value = 'success'
    archiveTask.value = res.data
    message.info('服务端已完成暂存校验，正在后台分片上传至所选网盘')
    if (res.data.status === 'running') {
      pollTimer = window.setTimeout(() => {
        void pollArchiveTask(res.data.taskId)
      }, 1200)
    }
  } catch (err: unknown) {
    uploadStatus.value = 'exception'
    const axiosErr = err as { response?: { data?: { message?: string } }; message?: string }
    archiveError.value =
      axiosErr?.response?.data?.message || axiosErr?.message || '上传安装包到服务端失败，请查看日志'
  } finally {
    uploadingToServer.value = false
  }
}

const retrySingleProvider = (provider: string) => {
  archiveForm.targets = [provider]
  if (!archiveForm.version && archiveTask.value?.version) {
    archiveForm.version = archiveTask.value.version
  }
  if (!installerFile.value) {
    message.info(
      `已仅勾选「${provider === 'baidu' ? '百度网盘' : '阿里云盘'}」，请重新选择安装包后点击上传`
    )
    return
  }
  void handleArchiveSubmit()
}

const applyParsedShares = (items: ParsedCloudShare[], version?: string) => {
  if (version && !publishForm.version.trim()) {
    publishForm.version = version
  }
  const summaryParts: string[] = []
  items.forEach(item => {
    const existing = publishForm.mirrors.find(m => m.provider === item.provider)
    if (existing) {
      existing.label = existing.label || item.label
      existing.url = item.url
      existing.code = item.code
    } else {
      publishForm.mirrors.push({
        provider: item.provider,
        label: item.label,
        url: item.url,
        code: item.code,
        format: 'folder',
        note: ''
      })
    }
    summaryParts.push(item.code ? `${item.label}（提取码 ${item.code}）` : item.label)
  })
  message.success(`已识别并填充：${summaryParts.join('、')}`)
}

const handleParseShareText = (textOverride?: string) => {
  const source = textOverride ?? sharePasteText.value
  const parsed = parseCloudShareText(source)
  if (parsed.items.length === 0) {
    message.warning('未识别到百度网盘或阿里云盘分享链接，请检查粘贴内容')
    return false
  }
  applyParsedShares(parsed.items, parsed.version)
  return true
}

const handleShareBoxPaste = (event: ClipboardEvent) => {
  const pasted = event.clipboardData?.getData('text')
  if (!pasted) {
    return
  }
  window.setTimeout(() => {
    const parsed = parseCloudShareText(sharePasteText.value || pasted)
    if (parsed.items.length > 0) {
      applyParsedShares(parsed.items, parsed.version)
    }
  }, 0)
}

const handleMirrorUrlPaste = (event: ClipboardEvent, mirror: ReleaseMirror) => {
  const pasted = event.clipboardData?.getData('text')
  if (!pasted) {
    return
  }
  const parsed = parseCloudShareText(pasted)
  if (parsed.items.length === 0) {
    return
  }
  event.preventDefault()
  if (parsed.items.length === 1 && parsed.items[0].provider === mirror.provider) {
    mirror.url = parsed.items[0].url
    mirror.code = parsed.items[0].code
    if (parsed.version && !publishForm.version.trim()) {
      publishForm.version = parsed.version
    }
    const codeTip = parsed.items[0].code ? `（提取码 ${parsed.items[0].code}）` : ''
    message.success(`已自动提取 ${parsed.items[0].label} 分享链接${codeTip}`)
    return
  }
  applyParsedShares(parsed.items, parsed.version)
}

async function handleFetchChangelog() {
  const version = changelogTargetVersion.value
  if (!/^\d+\.\d+\.\d+\.\d+$/.test(version)) {
    message.warning('请先填写 4 段版本号，例如 2.2.3.0')
    return
  }
  if (!publishForm.version.trim()) {
    publishForm.version = version
  }

  const seq = ++changelogRequestSeq
  const initialChangelog = publishForm.changelog
  fetchingChangelog.value = true
  const failureHint = '拉取失败，可直接导入本地 changelog.txt 或 CHANGELOG.md'
  try {
    const res = await getWindowsReleaseChangelog(version)
    if (
      seq !== changelogRequestSeq ||
      changelogTargetVersion.value !== version ||
      publishForm.changelog !== initialChangelog
    ) {
      return
    }
    if (res.data?.version && res.data.version !== version) {
      message.warning(`拉取结果版本不匹配（期望 v${version}），已保留原内容`)
      return
    }
    if (typeof res.data?.changelog !== 'string' || !res.data.changelog.trim()) {
      message.warning(failureHint)
      return
    }
    publishForm.changelog = res.data.changelog
    message.success(`已从仓库拉取 v${version} 更新日志`)
  } catch (err: unknown) {
    if (seq !== changelogRequestSeq) {
      return
    }
    const axiosErr = err as { resolved?: boolean }
    if (!axiosErr?.resolved) {
      message.warning(failureHint)
    }
  } finally {
    if (seq === changelogRequestSeq) {
      fetchingChangelog.value = false
    }
  }
}

async function handleImportChangelog(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) {
    return
  }
  if (file.size > MAX_CHANGELOG_FILE_BYTES) {
    message.warning('更新日志文件不能超过 512 KB，请确认选择的文件是否正确')
    input.value = ''
    return
  }
  const version = changelogTargetVersion.value
  const seq = ++changelogRequestSeq
  const initialChangelog = publishForm.changelog
  try {
    const text = await file.text()
    if (
      seq !== changelogRequestSeq ||
      changelogTargetVersion.value !== version ||
      publishForm.changelog !== initialChangelog
    ) {
      return
    }
    const parsed = parseChangelogFileContent(text, version)
    if (!parsed.ok) {
      message.warning(parsed.reason)
      return
    }
    if (!publishForm.version.trim() && version) {
      publishForm.version = version
    }
    publishForm.changelog = parsed.changelog
    message.success(
      parsed.matchedVersion
        ? `已从 ${file.name} 提取 v${version} 更新日志`
        : `已导入 ${file.name} 的更新日志`
    )
  } catch {
    if (seq === changelogRequestSeq) {
      message.warning('读取更新日志失败，请重新选择文件')
    }
  } finally {
    input.value = ''
  }
}

function handleCopyAnnouncement() {
  const version = changelogTargetVersion.value
  if (!/^\d+\.\d+\.\d+\.\d+$/.test(version)) {
    message.warning('请先填写 4 段版本号再复制更新公告')
    return
  }
  return copyText(formatReleaseAnnouncement(version, publishForm.changelog))
}

const cloneMirrors = (mirrors: ReleaseMirror[]): ReleaseMirror[] =>
  mirrors.map(m => ({
    provider: m.provider || 'baidu',
    label: m.label || '',
    url: m.url || '',
    code: m.code || '',
    format: m.format || 'folder',
    note: m.note || ''
  }))

const reuseCurrentMirrors = () => {
  const currentMirrors = activeManifest.value?.mirrors
  if (!currentMirrors || currentMirrors.length === 0) {
    message.warning('当前线上版本暂无可沿用的网盘分享链接')
    return
  }
  publishForm.mirrors = cloneMirrors(currentMirrors)
  message.success('已沿用当前线上版本的网盘分享链接')
}

function mirrorFormatLabel(format?: string) {
  const normalized = (format || '').trim().toLowerCase()
  if (normalized === 'folder') return '文件夹'
  return normalized ? `.${normalized}` : ''
}

const applyTaskToPublish = () => {
  if (!archiveTask.value) {
    return
  }
  publishForm.version = archiveTask.value.version
  publishForm.fileName = archiveTask.value.fileName
  publishForm.fileSizeBytes = archiveTask.value.fileSizeBytes
  publishForm.sha256 = archiveTask.value.sha256
  const hasFilledMirror = publishForm.mirrors.some(m => m.url && m.url.trim().length > 0)
  const currentMirrors = activeManifest.value?.mirrors
  if (!hasFilledMirror && currentMirrors && currentMirrors.length > 0) {
    publishForm.mirrors = cloneMirrors(currentMirrors)
    message.info('已带入归档制品信息，并自动沿用当前线上网盘分享链接')
    return
  }
  message.info('已带入归档制品信息，请核对网盘分享链接后发布')
}

const fillPublishFromRecord = (record: WindowsReleaseRecord) => {
  publishForm.version = record.version || ''
  publishForm.fileName = record.fileName || ''
  publishForm.fileSizeBytes = record.fileSizeBytes ?? null
  publishForm.sha256 = record.sha256 || ''
  publishForm.primaryDownloadUrl = record.primaryDownloadUrl || ''
  publishForm.fallbackDownloadUrl = record.fallbackDownloadUrl || ''
  publishForm.githubReleaseUrl = record.githubReleaseUrl || ''
  publishForm.changelog = record.changelog || ''
  publishForm.mirrors =
    record.mirrors && record.mirrors.length > 0
      ? record.mirrors.map(m => ({
          provider: m.provider || 'baidu',
          label: m.label || '',
          url: m.url || '',
          code: m.code || '',
          format: m.format || 'exe',
          note: m.note || ''
        }))
      : createDefaultMirrors()
  message.info(`已带入版本 ${record.version} 的配置`)
}

const onMirrorProviderChange = (mirror: ReleaseMirror) => {
  if (mirror.provider === 'baidu' && (!mirror.label || mirror.label === '阿里云盘')) {
    mirror.label = '百度网盘'
  } else if (mirror.provider === 'alipan' && (!mirror.label || mirror.label === '百度网盘')) {
    mirror.label = '阿里云盘'
  }
}

const addMirror = () => {
  publishForm.mirrors.push({
    provider: 'baidu',
    label: '百度网盘',
    url: '',
    code: '',
    format: 'folder',
    note: ''
  })
}

const removeMirror = (index: number) => {
  publishForm.mirrors.splice(index, 1)
}

const resetPublishForm = () => {
  publishForm.version = ''
  publishForm.fileName = ''
  publishForm.fileSizeBytes = null
  publishForm.sha256 = ''
  publishForm.primaryDownloadUrl = ''
  publishForm.fallbackDownloadUrl = ''
  publishForm.githubReleaseUrl = ''
  publishForm.changelog = ''
  publishForm.mirrors = createDefaultMirrors()
}

const handlePublishSubmit = async () => {
  const version = publishForm.version.trim()
  if (!/^\d+\.\d+\.\d+\.\d+$/.test(version)) {
    message.warning('请输入 4 段版本号，例如 2.2.3.0')
    return
  }

  const mirrors = publishForm.mirrors
    .filter(m => m.url && m.url.trim().length > 0)
    .map(m => ({
      provider: m.provider.trim(),
      label: m.label.trim(),
      url: m.url.trim(),
      code: (m.code || '').trim(),
      format: (m.format || 'exe').trim(),
      note: (m.note || '').trim()
    }))

  const payload: WindowsReleasePublishRequest = {
    version,
    architecture: 'x64',
    fileName: publishForm.fileName.trim() || undefined,
    fileSizeBytes: publishForm.fileSizeBytes || undefined,
    sha256: publishForm.sha256.trim() || undefined,
    primaryDownloadUrl: publishForm.primaryDownloadUrl.trim() || null,
    fallbackDownloadUrl: publishForm.fallbackDownloadUrl.trim() || null,
    githubReleaseUrl: publishForm.githubReleaseUrl.trim() || undefined,
    mirrors,
    changelog: publishForm.changelog.trim()
  }

  publishing.value = true
  try {
    await publishWindowsRelease(payload)
    message.success(`版本 ${version} 已发布并写入 latest.json`)
    void loadAll()
  } catch {
    // 错误提示已由 axios 拦截器统一弹出
  } finally {
    publishing.value = false
  }
}

const openRollbackModal = (version: string) => {
  rollbackTargetVersion.value = version
  rollbackDisableDirectUrl.value = false
  rollbackModalVisible.value = true
}

const handleConfirmRollback = async () => {
  if (!rollbackTargetVersion.value) {
    return
  }
  rollingBack.value = true
  try {
    const res = await rollbackWindowsRelease(
      rollbackTargetVersion.value,
      rollbackDisableDirectUrl.value
    )
    rollbackModalVisible.value = false
    Modal.success({
      title: `已回滚至版本 ${rollbackTargetVersion.value}`,
      content:
        res.data?.nextStepHint ||
        'latest.json 已回滚生效，请同时前往 GitHub Releases 将异常版本标记为 Pre-release。'
    })
    void loadAll()
  } catch {
    // 错误提示已由 axios 拦截器统一弹出
  } finally {
    rollingBack.value = false
  }
}

function taskStatusColor(status?: string) {
  if (status === 'succeeded') return 'green'
  if (status === 'partial_failed') return 'orange'
  if (status === 'failed') return 'red'
  return 'processing'
}

function taskStatusLabel(status?: string) {
  if (status === 'succeeded') return '全部归档成功'
  if (status === 'partial_failed') return '部分成功'
  if (status === 'failed') return '归档失败'
  return '上传中'
}

function providerStatusColor(status?: string) {
  if (status === 'succeeded') return 'green'
  if (status === 'failed') return 'red'
  if (status === 'uploading') return 'processing'
  return 'default'
}

function providerStatusLabel(status?: string) {
  if (status === 'succeeded') return '已归档'
  if (status === 'failed') return '失败'
  if (status === 'uploading') return '上传中'
  return '等待中'
}

function providerProgressStatus(status?: string): 'normal' | 'active' | 'success' | 'exception' {
  if (status === 'succeeded') return 'success'
  if (status === 'failed') return 'exception'
  if (status === 'uploading') return 'active'
  return 'normal'
}

function releaseStatusColor(status?: string) {
  if (status === 'published') return 'green'
  if (status === 'rolled_back') return 'red'
  return 'default'
}

function formatBytes(size?: number | null) {
  if (size === undefined || size === null || !Number.isFinite(size)) {
    return '-'
  }
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let value = size
  let index = 0
  while (value >= 1024 && index < units.length - 1) {
    value = value / 1024
    index += 1
  }
  return `${value.toFixed(index === 0 ? 0 : 2)} ${units[index]}`
}

async function copyText(text: string) {
  if (!text) {
    return
  }
  try {
    await navigator.clipboard.writeText(text)
    message.success('已复制到剪贴板')
  } catch {
    message.warning('复制失败，请手动选中复制')
  }
}

onMounted(() => {
  loadAll()
})

onBeforeUnmount(() => {
  stopPolling()
})
</script>

<style lang="less" scoped>
.windows-release-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.hash-code {
  word-break: break-all;
}

.manifest-preview {
  margin-top: 12px;
}

.json-pre {
  margin: 0;
  padding: 12px;
  border-radius: 6px;
  background: #fafafa;
  border: 1px solid #f0f0f0;
  font-size: 12px;
  overflow-x: auto;
}

.staging-progress-box {
  margin-bottom: 12px;
}

.staging-progress-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
  font-size: 13px;
}

.hint-text {
  color: rgba(0, 0, 0, 0.45);
  font-size: 13px;
}

.archive-result {
  margin-bottom: 12px;
}

.task-panel {
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid #f0f0f0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.task-panel-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.provider-card {
  height: 100%;
  padding: 14px 16px;
  border-radius: 8px;
  border: 1px solid #f0f0f0;
  background: #fafafa;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.provider-card--uploading {
  border-color: rgba(214, 105, 18, 0.45);
  background: rgba(214, 105, 18, 0.03);
}

.provider-card--succeeded {
  border-color: #b7eb8f;
  background: #f6ffed;
}

.provider-card--failed {
  border-color: #ffccc7;
  background: #fff2f0;
}

.provider-card-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.provider-card-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.65);
}

.provider-remote-path {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 4px;
  background: #ffffff;
  border: 1px solid #f0f0f0;
  font-size: 12px;
}

.provider-error {
  margin-top: 4px;
}

.task-digest-bar {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 12px;
  border-radius: 6px;
  background: #fafafa;
  border: 1px solid #f0f0f0;
}

.share-parser-box {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  border-radius: 6px;
  background: #fafafa;
  border: 1px dashed #d9d9d9;
}

.share-parser-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.changelog-actions {
  margin-bottom: 8px;
}

.mirror-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.mirror-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.advanced-collapse {
  margin-top: 4px;
}

.sub-text {
  color: rgba(0, 0, 0, 0.45);
  font-size: 12px;
}
</style>
