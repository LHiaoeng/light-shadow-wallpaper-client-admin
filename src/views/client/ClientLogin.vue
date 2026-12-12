<template>
  <main class="client-login">
    <div class="client-login__bg" aria-hidden="true">
      <img
        class="client-login__bg-img"
        :src="keyArt1280"
        :srcset="keyArtSrcSet"
        sizes="100vw"
        alt=""
      />
    </div>

    <header class="client-login__topbar">
      <img
        class="client-login__lockup"
        src="@/assets/breadj-lockup-navbar-light.svg"
        :alt="rawI18nText('clientLogin.brand')"
      />
      <div class="client-login__language">
        <SelectLanguage />
      </div>
    </header>

    <section class="client-login__stage">
      <div class="client-login__slot">
        <div class="client-login__card">
          <div class="client-login__content">
            <header class="client-login__header">
              <h1 id="client-login-title">{{ rawI18nText(`clientLogin.${mode}Title`) }}</h1>
              <p>{{ rawI18nText(`clientLogin.${mode}Description`) }}</p>
            </header>

            <div v-if="registrationSwitchVisible" class="client-login__mode-switch" role="tablist">
              <button
                type="button"
                :class="{ active: mode === 'login' }"
                role="tab"
                :aria-selected="mode === 'login'"
                @click="switchMode('login')"
              >
                {{ rawI18nText('clientLogin.loginTab') }}
              </button>
              <button
                type="button"
                :class="{ active: mode === 'register' }"
                role="tab"
                :aria-selected="mode === 'register'"
                @click="switchMode('register')"
              >
                {{ rawI18nText('clientLogin.registerTab') }}
              </button>
            </div>

            <a-alert
              v-if="registrationClosed"
              class="client-login__notice"
              type="warning"
              show-icon
              :message="rawI18nText('clientLogin.registrationClosed')"
            />

            <section class="client-login__form-wrap" aria-labelledby="client-login-title">
              <a-form
                ref="formRef"
                :model="formState"
                :rules="rules"
                layout="vertical"
                :required-mark="false"
                @finish="submit"
              >
                <a-form-item
                  class="client-login__field"
                  name="username"
                  :label="rawI18nText('clientLogin.username')"
                >
                  <a-input
                    v-model:value="formState.username"
                    :aria-label="rawI18nText('clientLogin.username')"
                    :placeholder="rawI18nText('clientLogin.usernamePlaceholder')"
                    allow-clear
                    autocomplete="username"
                    autofocus
                    :maxlength="mode === 'register' ? 32 : 64"
                    size="large"
                  >
                    <template #prefix>
                      <user-outlined aria-hidden="true" />
                    </template>
                  </a-input>
                </a-form-item>

                <a-form-item
                  class="client-login__field"
                  name="password"
                  :label="rawI18nText('clientLogin.password')"
                >
                  <a-input-password
                    v-model:value="formState.password"
                    :aria-label="rawI18nText('clientLogin.password')"
                    :placeholder="rawI18nText('clientLogin.passwordPlaceholder')"
                    :autocomplete="mode === 'register' ? 'new-password' : 'current-password'"
                    :maxlength="mode === 'register' ? 64 : 256"
                    size="large"
                  >
                    <template #prefix>
                      <lock-outlined aria-hidden="true" />
                    </template>
                  </a-input-password>
                </a-form-item>

                <a-form-item
                  v-if="mode === 'register'"
                  class="client-login__field"
                  name="confirmPassword"
                  :label="rawI18nText('clientLogin.confirmPassword')"
                >
                  <a-input-password
                    v-model:value="formState.confirmPassword"
                    :aria-label="rawI18nText('clientLogin.confirmPassword')"
                    :placeholder="rawI18nText('clientLogin.confirmPasswordPlaceholder')"
                    autocomplete="new-password"
                    maxlength="64"
                    size="large"
                  >
                    <template #prefix>
                      <lock-outlined aria-hidden="true" />
                    </template>
                  </a-input-password>
                </a-form-item>

                <p v-if="mode === 'register'" class="client-login__hint">
                  {{ rawI18nText('clientLogin.usernameRule') }}<br />{{
                    rawI18nText('clientLogin.passwordRule')
                  }}
                </p>
                <p v-if="mode === 'register'" class="client-login__note">
                  {{ rawI18nText('clientLogin.noRecoveryNote') }}
                </p>

                <a-alert
                  v-if="errorText"
                  class="client-login__error"
                  type="error"
                  show-icon
                  :message="errorText"
                />

                <a-button
                  class="client-login__submit"
                  type="primary"
                  size="large"
                  html-type="submit"
                  :disabled="!transactionId"
                  :loading="busy"
                >
                  {{ rawI18nText(`clientLogin.${mode}Submit`) }}
                </a-button>
              </a-form>
            </section>
          </div>
        </div>

        <footer class="client-login__footer">
          <p>{{ rawI18nText('clientLogin.footerNote') }}</p>
        </footer>
      </div>
    </section>

    <SliderCaptcha
      v-if="mode === 'register'"
      ref="captchaRef"
      :anonymous="true"
      :on-success="register"
    />
  </main>
</template>

<script setup lang="ts">
import axios from 'axios'
import type { Rule } from 'ant-design-vue/es/form'
import {
  confirmClientAuthorization,
  getClientAuthorizationOptions,
  HTTP_BAD_REQUEST,
  HTTP_CONFLICT,
  HTTP_FORBIDDEN,
  HTTP_OK,
  HTTP_TOO_MANY_REQUESTS,
  HTTP_UNAUTHORIZED,
  registerClientAuthorization
} from '@/api/client/authorization'
import type { ClientApiResult, ClientAuthorizationResult } from '@/api/client/authorization'
import { SliderCaptcha } from '@/components/Captcha'
import SelectLanguage from '@/components/SelectLanguage/index.vue'
import keyArt1280 from '@/assets/key-art/breadj-illust-toast-j-light-left-1280.webp'
import keyArt1920 from '@/assets/key-art/breadj-illust-toast-j-light-left-1920.webp'
import { useAdminI18n } from '@/hooks/i18n'

defineOptions({ name: 'ClientLogin' })

const AUTHORIZE_PATH_PREFIX = '/api/oauth2/authorize?'
const keyArtSrcSet = `${keyArt1280} 1280w, ${keyArt1920} 1920w`

const route = useRoute()
const { rawI18nText } = useAdminI18n()

const transactionId = typeof route.query.transactionId === 'string' ? route.query.transactionId : ''
const registrationClosed = ref(route.query.registrationClosed === '1')
const mode = ref<'login' | 'register'>(
  route.query.mode === 'register' && !registrationClosed.value ? 'register' : 'login'
)
const registrationEnabled = ref(mode.value === 'register')
const registrationSwitchVisible = computed(
  () => registrationEnabled.value && !registrationClosed.value
)
const formState = reactive({
  username: '',
  password: '',
  confirmPassword: ''
})
const busy = ref(false)
const errorKey = ref(transactionId ? '' : 'clientLogin.invalidRequest')
const errorText = computed(() => (errorKey.value ? rawI18nText(errorKey.value) : ''))
const captchaRef = ref<{ show: () => void }>()
const formRef = ref<{ clearValidate: () => void }>()

const rules = computed<Record<string, Rule[]>>(() => ({
  username: [
    { required: true, whitespace: true, message: rawI18nText('clientLogin.usernameRequired') },
    ...(mode.value === 'register'
      ? [{ pattern: /^[A-Za-z0-9_]{3,32}$/, message: rawI18nText('clientLogin.invalidUsername') }]
      : [])
  ],
  password: [
    { required: true, message: rawI18nText('clientLogin.passwordRequired') },
    ...(mode.value === 'register'
      ? [
          {
            pattern: /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/,
            message: rawI18nText('clientLogin.weakPassword')
          }
        ]
      : [])
  ],
  confirmPassword: [
    { required: true, message: rawI18nText('clientLogin.confirmPasswordRequired') },
    {
      validator: (_rule, value) =>
        mode.value !== 'register' || value === formState.password
          ? Promise.resolve()
          : Promise.reject(rawI18nText('clientLogin.confirmPasswordMismatch'))
    }
  ]
}))

function clearSensitiveFields() {
  formState.password = ''
  formState.confirmPassword = ''
}

function switchMode(nextMode: 'login' | 'register') {
  mode.value = nextMode
  clearSensitiveFields()
  errorKey.value = transactionId ? '' : 'clientLogin.invalidRequest'
  formRef.value?.clearValidate()
}

function mapRegisterErrorKey(status: number | undefined, backendMessage: string): string {
  if (status === HTTP_CONFLICT) {
    return backendMessage.includes('保留')
      ? 'clientLogin.usernameReserved'
      : 'clientLogin.usernameTaken'
  }
  if (status === HTTP_BAD_REQUEST) {
    if (backendMessage.includes('用户名')) return 'clientLogin.invalidUsername'
    if (backendMessage.includes('密码')) return 'clientLogin.weakPassword'
    return 'clientLogin.captchaFailed'
  }
  if (status === HTTP_UNAUTHORIZED) return 'clientLogin.sessionExpired'
  if (status === HTTP_FORBIDDEN) return 'clientLogin.registrationClosed'
  if (status === HTTP_TOO_MANY_REQUESTS) return 'clientLogin.rateLimited'
  return 'clientLogin.registerFailed'
}

onMounted(async () => {
  try {
    const result = await getClientAuthorizationOptions()
    if (result?.data?.registrationEnabled === false) {
      registrationEnabled.value = false
      if (mode.value === 'register' || route.query.mode === 'register') {
        registrationClosed.value = true
      }
    } else if (result?.data?.registrationEnabled === true) {
      registrationEnabled.value = true
    }
  } catch {
    // Backend remains authoritative when the public options request is unavailable.
    registrationEnabled.value = !registrationClosed.value
  }
  if (!registrationEnabled.value && mode.value === 'register') {
    switchMode('login')
  }
})

watchEffect(() => {
  document.title = `${rawI18nText(`clientLogin.${mode.value}Title`)} - ${rawI18nText(
    'clientLogin.brand'
  )}`
})

const submit = async () => {
  if (busy.value || !transactionId) return
  if (mode.value === 'register') {
    captchaRef.value?.show()
    return
  }
  await sendLogin()
}

const runAuthorizationRequest = async (
  execute: () => Promise<ClientApiResult<ClientAuthorizationResult>>,
  onFailure: (error: unknown) => void
) => {
  busy.value = true
  errorKey.value = ''
  try {
    const result = await execute()
    const authorizeUrl = result?.data?.authorizeUrl
    if (
      result?.code !== HTTP_OK ||
      typeof authorizeUrl !== 'string' ||
      !authorizeUrl.startsWith(AUTHORIZE_PATH_PREFIX)
    ) {
      throw result
    }
    clearSensitiveFields()
    window.location.assign(authorizeUrl)
  } catch (error) {
    clearSensitiveFields()
    onFailure(error)
  } finally {
    busy.value = false
  }
}

const sendLogin = async () => {
  await runAuthorizationRequest(
    () =>
      confirmClientAuthorization({
        transactionId,
        username: formState.username,
        password: formState.password
      }),
    error => {
      if (axios.isAxiosError(error)) {
        errorKey.value =
          error.response?.status === HTTP_UNAUTHORIZED
            ? 'clientLogin.invalidCredentials'
            : 'clientLogin.requestFailed'
        return
      }
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? (error as ClientApiResult<unknown>).code
          : undefined
      errorKey.value =
        code === HTTP_UNAUTHORIZED ? 'clientLogin.invalidCredentials' : 'clientLogin.invalidRequest'
    }
  )
}

const register = async (captchaId: string) => {
  if (busy.value || !transactionId) return
  await runAuthorizationRequest(
    () =>
      registerClientAuthorization({
        transactionId,
        username: formState.username.trim(),
        password: formState.password,
        captchaId
      }),
    error => {
      const status = axios.isAxiosError(error)
        ? error.response?.status
        : typeof error === 'object' && error !== null && 'code' in error
        ? (error as ClientApiResult<unknown>).code
        : undefined
      if (status === HTTP_FORBIDDEN) {
        registrationEnabled.value = false
        registrationClosed.value = true
        switchMode('login')
        return
      }
      const backendMessage = axios.isAxiosError(error)
        ? typeof error.response?.data?.message === 'string'
          ? error.response.data.message
          : ''
        : typeof error === 'object' && error !== null && 'message' in error
        ? String((error as ClientApiResult<unknown>).message || '')
        : ''
      errorKey.value = mapRegisterErrorKey(status, backendMessage)
    }
  )
}
</script>

<style scoped>
.client-login {
  position: relative;
  display: flex;
  min-height: 100dvh;
  flex-direction: column;
  background-color: #fff6e8;
  overflow-x: hidden;
}

.client-login__bg {
  position: fixed;
  inset: 0;
  z-index: 0;
  background-color: #fff6e8;
  pointer-events: none;
}

.client-login__bg-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: left center;
}

.client-login__topbar {
  position: relative;
  z-index: 2;
  display: flex;
  width: 100%;
  padding: 24px 40px 0;
  align-items: center;
  justify-content: space-between;
}

.client-login__lockup {
  display: block;
  width: auto;
  height: 44px;
  object-fit: contain;
}

.client-login__language :deep(.ant-dropdown-trigger) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 36px;
  min-height: 36px;
  border-radius: 6px;
  color: #595959;
  transition: background-color 180ms cubic-bezier(0.22, 1, 0.36, 1),
    color 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.client-login__language :deep(.ant-dropdown-trigger:hover) {
  background-color: rgb(0 0 0 / 5%);
  color: #2b231e;
}

.client-login__stage {
  position: relative;
  z-index: 1;
  display: grid;
  flex: 1;
  width: 100%;
  max-width: 1440px;
  margin: 0 auto;
  padding: 20px 72px 32px 48px;
  grid-template-columns: minmax(0, 1fr) minmax(380px, 420px);
  align-items: center;
}

.client-login__slot {
  grid-column: 2;
  width: 100%;
}

.client-login__card {
  width: 100%;
  padding: 36px 36px 32px;
  border: 1px solid rgb(214 105 18 / 12%);
  border-radius: 12px;
  background: rgb(255 255 255 / 88%);
  box-shadow: 0 12px 36px rgb(43 35 30 / 8%), 0 2px 8px rgb(43 35 30 / 4%);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
}

.client-login__content {
  width: 100%;
  animation: client-form-enter 220ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.client-login__header {
  margin-bottom: 24px;
}

.client-login__header h1 {
  margin: 0 0 8px;
  color: #2b231e;
  font-size: 24px;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.25;
}

.client-login__header p {
  margin: 0;
  color: #85776e;
  font-size: 14px;
  line-height: 1.6;
}

.client-login__mode-switch {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  padding: 4px;
  margin-bottom: 20px;
  border-radius: 8px;
  background: #f5f5f5;
}

.client-login__mode-switch button {
  min-height: 34px;
  padding: 4px 12px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: #595959;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 180ms cubic-bezier(0.22, 1, 0.36, 1),
    color 180ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.client-login__mode-switch button:hover:not(.active) {
  color: #2b231e;
}

.client-login__mode-switch button.active {
  background: #ffffff;
  color: #2b231e;
  font-weight: 600;
  box-shadow: 0 1px 2px rgb(0 0 0 / 8%);
}

.client-login__notice {
  margin-bottom: 18px;
  border-radius: 6px;
}

.client-login__field {
  margin-bottom: 16px;
}

.client-login__field :deep(.ant-form-item-label > label) {
  color: #2b231e;
  font-size: 14px;
  font-weight: 500;
}

.client-login__field :deep(.ant-input-affix-wrapper) {
  min-height: 40px;
  border-radius: 6px;
  border-color: #d9d9d9;
  transition: border-color 180ms cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.client-login__field :deep(.ant-input-affix-wrapper:hover) {
  border-color: var(--ant-primary-color, #d66912);
}

.client-login__field :deep(.ant-input-affix-wrapper-focused),
.client-login__field :deep(.ant-input-affix-wrapper:focus-within) {
  border-color: var(--ant-primary-color, #d66912);
  box-shadow: 0 0 0 2px var(--ant-primary-color-outline, rgb(214 105 18 / 20%));
}

.client-login__field :deep(.ant-input::placeholder) {
  color: rgb(0 0 0 / 65%);
}

.client-login__field :deep(.ant-input-prefix) {
  margin-right: 10px;
  color: #8c8c8c;
}

.client-login__hint,
.client-login__note {
  margin: -4px 0 12px;
  color: #6e5f55;
  font-size: 13px;
  line-height: 1.55;
}

.client-login__note {
  margin-top: -4px;
  color: #85776e;
}

.client-login__error {
  margin-bottom: 16px;
  border-radius: 6px;
}

.client-login__submit {
  width: 100%;
  height: 40px;
  margin-top: 4px;
  border-color: var(--ant-primary-color, #d66912);
  border-radius: 6px;
  background: var(--ant-primary-color, #d66912);
  color: #ffffff;
  font-size: 14px;
  font-weight: 500;
  transition: background-color 180ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.client-login__submit:hover,
.client-login__submit:focus {
  border-color: var(--ant-primary-color-hover, #bf5b0e);
  background: var(--ant-primary-color-hover, #bf5b0e);
  color: #ffffff;
}

.client-login__submit:active {
  border-color: var(--ant-primary-color-active, #a64e0a);
  background: var(--ant-primary-color-active, #a64e0a);
  color: #ffffff;
}

.client-login__submit[disabled],
.client-login__submit[disabled]:hover {
  border-color: #e5e7eb;
  background: #f3f4f6;
  color: #8c8c8c;
}

.client-login__submit:focus-visible,
.client-login__mode-switch button:focus-visible,
.client-login__field :deep(.ant-input-affix-wrapper:focus-visible),
.client-login__language :deep(.ant-dropdown-trigger:focus-visible) {
  outline: 2px solid var(--ant-primary-color, #d66912);
  outline-offset: 2px;
}

.client-login__footer {
  padding-top: 14px;
  text-align: center;
}

.client-login__footer p {
  margin: 0;
  color: #85776e;
  font-size: 13px;
  line-height: 1.5;
}

@keyframes client-form-enter {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (max-width: 959px) {
  .client-login__bg-img {
    object-position: center top;
    opacity: 0.22;
  }

  .client-login__topbar {
    padding: 16px 20px 0;
  }

  .client-login__lockup {
    height: 36px;
  }

  .client-login__stage {
    padding: 24px 16px 32px;
    grid-template-columns: 1fr;
    justify-items: center;
  }

  .client-login__slot {
    grid-column: 1;
    max-width: 420px;
  }

  .client-login__card {
    padding: 28px 24px 24px;
    background: rgb(255 255 255 / 94%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .client-login__content {
    animation: none;
  }

  .client-login__mode-switch button,
  .client-login__field :deep(.ant-input-affix-wrapper),
  .client-login__submit,
  .client-login__language :deep(.ant-dropdown-trigger) {
    transition: none;
  }
}
</style>
