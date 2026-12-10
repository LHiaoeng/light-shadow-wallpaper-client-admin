<template>
  <a-modal
    v-model:visible="visible"
    :title="rawI18nText('captcha.title', '安全验证')"
    :footer="null"
    :width="360"
    centered
    :mask-closable="true"
    :keyboard="true"
    wrap-class-name="slider-captcha-modal"
    @cancel="closeCaptcha"
  >
    <div class="slider-captcha">
      <div class="slider-captcha__canvas">
        <template v-if="captchaData">
          <img
            ref="bgImgRef"
            class="slider-captcha__bg"
            alt=""
            :src="captchaData.captcha.backgroundImage"
            draggable="false"
            @load="syncBounds"
          />
          <img
            ref="sliderImgRef"
            class="slider-captcha__piece"
            :style="sliderImgStyle"
            alt=""
            :src="captchaData.captcha.templateImage"
            draggable="false"
            @load="syncBounds"
          />
        </template>

        <div v-if="loading" class="slider-captcha__overlay">
          <a-spin />
        </div>

        <div v-else-if="loadError" class="slider-captcha__overlay slider-captcha__overlay--error">
          <p class="slider-captcha__error-text">
            {{ rawI18nText('captcha.loadFailed', '验证码加载失败，请刷新重试') }}
          </p>
          <a-button size="small" type="primary" @click="refreshCaptcha">
            {{ rawI18nText('captcha.refresh', '刷新') }}
          </a-button>
        </div>
      </div>

      <div
        ref="trackRef"
        class="slider-captcha__track"
        :class="[
          `slider-captcha__track--${status}`,
          { 'slider-captcha__track--disabled': interactionDisabled }
        ]"
      >
        <div class="slider-captcha__fill" :style="sliderFillStyle"></div>
        <span class="slider-captcha__hint" :class="{ 'slider-captcha__hint--hidden': moveX > 8 }">
          {{ rawI18nText('captcha.hint', '向右拖动滑块完成拼图') }}
        </span>
        <button
          type="button"
          class="slider-captcha__handle"
          :style="sliderHandleStyle"
          :disabled="interactionDisabled"
          :aria-label="rawI18nText('captcha.hint', '向右拖动滑块完成拼图')"
          @mousedown="handleDown"
          @touchstart.prevent="handleDown"
        >
          <CheckOutlined v-if="status === 'success'" />
          <CloseOutlined v-else-if="status === 'error'" />
          <ArrowRightOutlined v-else />
        </button>
      </div>

      <div class="slider-captcha__footer">
        <span class="slider-captcha__status" :class="`slider-captcha__status--${status}`">
          {{ statusMessage }}
        </span>
        <a-button
          type="text"
          size="small"
          class="slider-captcha__refresh"
          :loading="loading"
          @click="refreshCaptcha"
        >
          <template #icon>
            <ReloadOutlined />
          </template>
          {{ rawI18nText('captcha.refresh', '刷新') }}
        </a-button>
      </div>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import {
  ArrowRightOutlined,
  CheckOutlined,
  CloseOutlined,
  ReloadOutlined
} from '@ant-design/icons-vue'
import { captchaGen, captchaCheck, type CaptchaData } from '@/api/auth/captcha'
import type { CaptchaConfig, CaptchaProps } from '@/components/Captcha/types'
import { useCaptcha } from '@/components/Captcha/useCaptcha'
import { useAdminI18n } from '@/hooks/i18n'
import type { CSSProperties } from 'vue'

type CaptchaStatus = 'idle' | 'dragging' | 'verifying' | 'success' | 'error'

const HANDLE_WIDTH = 44

const props = defineProps<CaptchaProps>()
const { rawI18nText } = useAdminI18n()

const visible = ref(false)
const loading = ref(false)
const loadError = ref(false)
const status = ref<CaptchaStatus>('idle')

const bgImgRef = ref<HTMLImageElement>()
const sliderImgRef = ref<HTMLImageElement>()
const trackRef = ref<HTMLDivElement>()
const captchaData = ref<CaptchaData>()

const moveX = ref(0)
let feedbackTimer: ReturnType<typeof setTimeout> | undefined

const interactionDisabled = computed(
  () =>
    loading.value || loadError.value || status.value === 'verifying' || status.value === 'success'
)

const statusMessage = computed(() => {
  if (loading.value) return rawI18nText('captcha.loading', '加载验证码中...')
  if (status.value === 'verifying') return rawI18nText('captcha.verifying', '验证中...')
  if (status.value === 'success') return rawI18nText('captcha.success', '验证通过')
  if (status.value === 'error') return rawI18nText('captcha.failed', '验证未通过，请重试')
  return ''
})

const sliderImgStyle = computed<CSSProperties>(() => ({
  transform: `translateX(${moveX.value}px)`
}))

const sliderHandleStyle = computed<CSSProperties>(() => ({
  transform: `translateX(${moveX.value}px)`
}))

const sliderFillStyle = computed<CSSProperties>(() => ({
  width: moveX.value > 0 ? `${moveX.value + 6}px` : '0px'
}))

function clearFeedbackTimer() {
  if (feedbackTimer) {
    clearTimeout(feedbackTimer)
    feedbackTimer = undefined
  }
}

function reset() {
  clearFeedbackTimer()
  moveX.value = 0
  status.value = 'idle'
}

function syncBounds() {
  const bg = bgImgRef.value
  const piece = sliderImgRef.value
  if (!bg || !piece || !bg.clientWidth || !piece.clientWidth) return
  const bgW = bg.clientWidth
  const bgH = bg.clientHeight
  const pieceW = piece.clientWidth
  const pieceH = piece.clientHeight
  const trackW = trackRef.value?.clientWidth || bgW
  const maxSlide = Math.max(0, Math.min(bgW - pieceW, trackW - HANDLE_WIDTH))
  initConfig(bgW, bgH, pieceW, pieceH, maxSlide)
}

function closeCaptcha() {
  clearFeedbackTimer()
  cleanup()
  visible.value = false
}

function refreshCaptcha() {
  reset()
  loading.value = true
  loadError.value = false
  captchaGen(undefined, props.anonymous)
    .then(res => {
      captchaData.value = res
      nextTick(() => {
        syncBounds()
      })
    })
    .catch(() => {
      loadError.value = true
    })
    .finally(() => {
      loading.value = false
    })
}

function doDown() {
  status.value = 'dragging'
}

function doMove(config: CaptchaConfig) {
  moveX.value = config.moveX ?? 0
}

function handleVerificationFailed() {
  status.value = 'error'
  clearFeedbackTimer()
  feedbackTimer = setTimeout(() => {
    if (visible.value) {
      refreshCaptcha()
    }
  }, 700)
}

function valid(config: CaptchaConfig) {
  if (!captchaData.value) return
  status.value = 'verifying'
  const {
    bgImageWidth,
    bgImageHeight,
    templateImageWidth,
    templateImageHeight,
    startTime: startSlidingTime,
    stopTime: endSlidingTime,
    trackArr: trackList
  } = config
  const captchaCheckConfig = {
    bgImageWidth,
    bgImageHeight,
    templateImageWidth,
    templateImageHeight,
    startSlidingTime,
    endSlidingTime,
    trackList
  }
  const { id } = captchaData.value
  captchaCheck(id, captchaCheckConfig, props.anonymous)
    .then(res => {
      if (res) {
        status.value = 'success'
        clearFeedbackTimer()
        feedbackTimer = setTimeout(() => {
          props.onSuccess?.(id)
          closeCaptcha()
        }, 220)
      } else {
        handleVerificationFailed()
      }
    })
    .catch(() => {
      handleVerificationFailed()
    })
}

const { initConfig, down, cleanup } = useCaptcha({ doDown, doMove, valid })

function handleDown(event: MouseEvent | TouchEvent) {
  if (interactionDisabled.value || !captchaData.value) return
  syncBounds()
  down(event)
}

onBeforeUnmount(() => {
  clearFeedbackTimer()
  cleanup()
})

defineExpose({
  show() {
    visible.value = true
    refreshCaptcha()
  }
})
</script>

<style lang="less" scoped>
.slider-captcha {
  user-select: none;
}

.slider-captcha__canvas {
  position: relative;
  width: 100%;
  aspect-ratio: 600 / 360;
  overflow: hidden;
  border: 1px solid #f0f0f0;
  border-radius: 6px;
  background: #fafafa;
}

.slider-captcha__bg {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: fill;
}

.slider-captcha__piece {
  position: absolute;
  top: 0;
  left: 0;
  display: block;
  width: auto;
  height: 100%;
  pointer-events: none;
}

.slider-captcha__overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 16px;
  background: rgb(255 255 255 / 88%);
  text-align: center;
}

.slider-captcha__error-text {
  margin: 0;
  color: #595959;
  font-size: 13px;
  line-height: 1.5;
}

.slider-captcha__track {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 40px;
  margin-top: 16px;
  overflow: hidden;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  background: #f5f5f5;
  transition: border-color 180ms cubic-bezier(0.22, 1, 0.36, 1),
    background-color 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.slider-captcha__track--dragging {
  border-color: var(--ant-primary-color, #d66912);
}

.slider-captcha__track--success {
  border-color: #52c41a;
}

.slider-captcha__track--error {
  border-color: #ff4d4f;
  animation: slider-captcha-shake 280ms cubic-bezier(0.36, 0.07, 0.19, 0.97);
}

.slider-captcha__fill {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  background: var(--ant-primary-1, #fdf0e4);
  pointer-events: none;
}

.slider-captcha__track--success .slider-captcha__fill {
  background: #f6ffed;
}

.slider-captcha__track--error .slider-captcha__fill {
  background: #fff2f0;
}

.slider-captcha__hint {
  position: relative;
  z-index: 1;
  padding-left: 24px;
  color: #8c8c8c;
  font-size: 13px;
  line-height: 1;
  pointer-events: none;
  transition: opacity 160ms ease-out;
}

.slider-captcha__hint--hidden {
  opacity: 0;
}

.slider-captcha__handle {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 100%;
  padding: 0;
  border: 0;
  border-right: 1px solid #d9d9d9;
  border-radius: 5px;
  background: #ffffff;
  color: #595959;
  font-size: 15px;
  cursor: grab;
  touch-action: none;
  box-shadow: 0 1px 2px rgb(0 0 0 / 6%);
  transition: background-color 180ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 180ms cubic-bezier(0.22, 1, 0.36, 1), color 180ms cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 180ms cubic-bezier(0.22, 1, 0.36, 1);

  &:hover:not(:disabled) {
    border-color: var(--ant-primary-color, #d66912);
    background: var(--ant-primary-color, #d66912);
    color: #ffffff;
  }

  &:focus-visible {
    outline: 2px solid var(--ant-primary-color, #d66912);
    outline-offset: -2px;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.7;
  }
}

.slider-captcha__track--dragging .slider-captcha__handle {
  border-color: var(--ant-primary-color, #d66912);
  background: var(--ant-primary-color, #d66912);
  color: #ffffff;
  cursor: grabbing;
  box-shadow: none;
}

.slider-captcha__track--success .slider-captcha__handle {
  border-color: #52c41a;
  background: #52c41a;
  color: #ffffff;
  box-shadow: none;
}

.slider-captcha__track--error .slider-captcha__handle {
  border-color: #ff4d4f;
  background: #ff4d4f;
  color: #ffffff;
  box-shadow: none;
}

.slider-captcha__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 28px;
  margin-top: 12px;
  gap: 8px;
}

.slider-captcha__status {
  color: #8c8c8c;
  font-size: 13px;
  line-height: 1.4;
}

.slider-captcha__status--success {
  color: #52c41a;
}

.slider-captcha__status--error {
  color: #ff4d4f;
}

.slider-captcha__refresh {
  padding: 0 6px;
  color: #595959;

  &:hover {
    color: var(--ant-primary-color, #d66912);
  }
}

@keyframes slider-captcha-shake {
  0%,
  100% {
    transform: translateX(0);
  }
  20%,
  60% {
    transform: translateX(-4px);
  }
  40%,
  80% {
    transform: translateX(4px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .slider-captcha__track,
  .slider-captcha__hint,
  .slider-captcha__handle {
    transition: none;
  }

  .slider-captcha__track--error {
    animation: none;
  }
}
</style>
