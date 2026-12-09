<template>
  <main class="client-login">
    <aside class="client-login__showcase">
      <img class="client-login__backdrop" src="@/assets/client-auth-backdrop.jpg" alt="" />
      <div class="client-login__showcase-overlay">
        <div class="client-login__brand-bar">
          <div class="client-login__brand-row">
            <img
              class="client-login__lockup"
              src="@/assets/breadj-lockup-horizontal-color.svg"
              :alt="rawI18nText('clientLogin.brand')"
            />
          </div>
          <div class="client-login__language client-login__language--mobile">
            <SelectLanguage />
          </div>
        </div>

        <div class="client-login__statement">
          <p class="client-login__showcase-eyebrow">
            {{ rawI18nText('clientLogin.brand') }}
          </p>
          <p class="client-login__showcase-headline">
            {{ rawI18nText('clientLogin.showcaseHeadline') }}
          </p>
          <p class="client-login__showcase-subline">
            {{ rawI18nText('clientLogin.showcaseSubline') }}
          </p>
        </div>
      </div>
    </aside>

    <section class="client-login__panel">
      <header class="client-login__topbar">
        <div class="client-login__language client-login__language--desktop">
          <SelectLanguage />
        </div>
      </header>

      <div class="client-login__stage">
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
import { useAdminI18n } from '@/hooks/i18n'

defineOptions({ name: 'ClientLogin' })

const AUTHORIZE_PATH_PREFIX = '/api/oauth2/authorize?'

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
const errorText = ref(transactionId ? '' : rawI18nText('clientLogin.invalidRequest'))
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
  errorText.value = transactionId ? '' : rawI18nText('clientLogin.invalidRequest')
  formRef.value?.clearValidate()
}

function mapRegisterErrorMessage(status: number | undefined, backendMessage: string): string {
  if (status === HTTP_CONFLICT) {
    return backendMessage.includes('保留')
      ? rawI18nText('clientLogin.usernameReserved')
      : rawI18nText('clientLogin.usernameTaken')
  }
  if (status === HTTP_BAD_REQUEST) {
    if (backendMessage.includes('用户名')) return rawI18nText('clientLogin.invalidUsername')
    if (backendMessage.includes('密码')) return rawI18nText('clientLogin.weakPassword')
    return rawI18nText('clientLogin.captchaFailed')
  }
  if (status === HTTP_UNAUTHORIZED) return rawI18nText('clientLogin.sessionExpired')
  if (status === HTTP_FORBIDDEN) return rawI18nText('clientLogin.registrationClosed')
  if (status === HTTP_TOO_MANY_REQUESTS) return rawI18nText('clientLogin.rateLimited')
  return rawI18nText('clientLogin.registerFailed')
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
  errorText.value = ''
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
        errorText.value =
          error.response?.status === HTTP_UNAUTHORIZED
            ? rawI18nText('clientLogin.invalidCredentials')
            : rawI18nText('clientLogin.requestFailed')
        return
      }
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? (error as ClientApiResult<unknown>).code
          : undefined
      errorText.value =
        code === HTTP_UNAUTHORIZED
          ? rawI18nText('clientLogin.invalidCredentials')
          : rawI18nText('clientLogin.invalidRequest')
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
      errorText.value = mapRegisterErrorMessage(status, backendMessage)
    }
  )
}
</script>

<style scoped>
.client-login {
  display: grid;
  min-height: 100dvh;
  grid-template-columns: minmax(0, 1.25fr) minmax(430px, 490px);
  background: #ffffff;
  overflow-x: hidden;
}

.client-login__showcase {
  position: relative;
  min-height: 100dvh;
  background: #fff3e6;
  overflow: hidden;
}

.client-login__backdrop {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 54% 48%;
  transform: scale(1.04);
}

.client-login__showcase-overlay {
  position: relative;
  z-index: 1;
  display: flex;
  height: 100%;
  padding: 36px 44px 44px;
  flex-direction: column;
  justify-content: space-between;
  background: linear-gradient(
    180deg,
    rgb(255 243 230 / 82%) 0%,
    rgb(255 243 230 / 16%) 26%,
    rgb(255 243 230 / 0%) 50%,
    rgb(255 243 230 / 24%) 72%,
    rgb(255 243 230 / 88%) 100%
  );
}

.client-login__brand-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.client-login__brand-row {
  display: inline-flex;
  align-items: center;
  gap: 12px;
}

.client-login__lockup {
  display: block;
  width: auto;
  height: 58px;
  object-fit: contain;
}

.client-login__language--mobile {
  display: none;
}

.client-login__statement {
  max-width: 440px;
}

.client-login__showcase-eyebrow {
  margin: 0 0 8px;
  color: #D66912;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.02em;
  line-height: 1.4;
}

.client-login__showcase-headline {
  margin: 0 0 8px;
  color: #1f1a17;
  font-size: 28px;
  font-weight: 700;
  letter-spacing: -0.025em;
  line-height: 1.25;
}

.client-login__showcase-subline {
  margin: 0;
  color: #5c493a;
  font-size: 14px;
  line-height: 1.6;
}

.client-login__panel {
  display: flex;
  min-height: 100dvh;
  padding: 24px 52px 28px;
  flex-direction: column;
  justify-content: space-between;
  border-left: 1px solid rgb(138 59 11 / 10%);
  background: #ffffff;
}

.client-login__topbar {
  display: flex;
  min-height: 36px;
  align-items: center;
  justify-content: flex-end;
}

.client-login__language--desktop :deep(.ant-dropdown-trigger) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 36px;
  min-height: 36px;
  border-radius: 8px;
  color: #595959;
  transition: background-color 180ms cubic-bezier(0.22, 1, 0.36, 1),
    color 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.client-login__language--desktop :deep(.ant-dropdown-trigger:hover) {
  background-color: rgb(15 23 42 / 5%);
  color: #141414;
}

.client-login__stage {
  display: flex;
  flex: 1;
  padding: 24px 0;
  align-items: center;
  justify-content: center;
}

.client-login__content {
  width: 100%;
  max-width: 368px;
  animation: client-form-enter 220ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.client-login__header {
  margin-bottom: 24px;
}

.client-login__header h1 {
  margin: 0 0 8px;
  color: #141414;
  font-size: 28px;
  font-weight: 700;
  letter-spacing: -0.025em;
  line-height: 1.2;
}

.client-login__header p {
  margin: 0;
  color: #595959;
  font-size: 14px;
  line-height: 1.6;
}

.client-login__mode-switch {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  padding: 4px;
  margin-bottom: 24px;
  border-radius: 10px;
  background: #f3f4f6;
}

.client-login__mode-switch button {
  min-height: 38px;
  padding: 6px 12px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: #595959;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 180ms cubic-bezier(0.22, 1, 0.36, 1),
    color 180ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.client-login__mode-switch button:hover:not(.active) {
  color: #141414;
}

.client-login__mode-switch button.active {
  background: #ffffff;
  color: #141414;
  font-weight: 600;
  box-shadow: 0 1px 3px rgb(15 23 42 / 10%), 0 1px 2px rgb(15 23 42 / 6%);
}

.client-login__notice {
  margin-bottom: 20px;
  border-radius: 10px;
}

.client-login__field {
  margin-bottom: 18px;
}

.client-login__field :deep(.ant-form-item-label > label) {
  color: #1f1f1f;
  font-size: 14px;
  font-weight: 500;
}

.client-login__field :deep(.ant-input-affix-wrapper) {
  min-height: 46px;
  border-radius: 10px;
  border-color: #d9d9d9;
  transition: border-color 180ms cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.client-login__field :deep(.ant-input-affix-wrapper:hover) {
  border-color: #D66912;
}

.client-login__field :deep(.ant-input-affix-wrapper-focused),
.client-login__field :deep(.ant-input-affix-wrapper:focus-within) {
  border-color: #D66912;
  box-shadow: 0 0 0 3px rgb(184 85 10 / 14%);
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
  margin: -6px 0 14px;
  color: #595959;
  font-size: 13px;
  line-height: 1.55;
}

.client-login__note {
  margin-top: -4px;
  color: #737373;
}

.client-login__error {
  margin-bottom: 18px;
  border-radius: 10px;
}

.client-login__submit {
  width: 100%;
  height: 46px;
  margin-top: 4px;
  border-color: #D66912;
  border-radius: 10px;
  background: #D66912;
  color: #ffffff;
  font-size: 14px;
  font-weight: 600;
  transition: background-color 180ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.client-login__submit:hover,
.client-login__submit:focus {
  border-color: #a84b06;
  background: #a84b06;
  color: #ffffff;
}

.client-login__submit:active {
  border-color: #923b00;
  background: #923b00;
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
.client-login__language--desktop :deep(.ant-dropdown-trigger:focus-visible) {
  outline: 2px solid #D66912;
  outline-offset: 2px;
}

.client-login__footer {
  padding-top: 12px;
  text-align: center;
}

.client-login__footer p {
  margin: 0;
  color: #737373;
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
  .client-login {
    grid-template-columns: 1fr;
    grid-template-rows: auto 1fr;
  }

  .client-login__showcase {
    min-height: 184px;
  }

  .client-login__showcase-overlay {
    padding: 20px 24px 24px;
    gap: 20px;
    background: linear-gradient(
      180deg,
      rgb(255 243 230 / 86%) 0%,
      rgb(255 243 230 / 68%) 48%,
      rgb(255 243 230 / 92%) 100%
    );
  }

  .client-login__lockup {
    height: 44px;
  }

  .client-login__language--mobile {
    display: inline-flex;
  }

  .client-login__language--mobile :deep(.ant-dropdown-trigger) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 36px;
    min-height: 36px;
    border-radius: 8px;
    color: #4a3a2e;
    transition: background-color 180ms cubic-bezier(0.22, 1, 0.36, 1),
      color 180ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .client-login__language--mobile :deep(.ant-dropdown-trigger:hover) {
    background-color: rgb(184 85 10 / 8%);
    color: #1f1a17;
  }

  .client-login__language--mobile :deep(.ant-dropdown-trigger:focus-visible) {
    outline: 2px solid #D66912;
    outline-offset: 2px;
  }

  .client-login__showcase-eyebrow {
    margin-bottom: 4px;
    font-size: 12px;
  }

  .client-login__showcase-headline {
    margin-bottom: 4px;
    font-size: 20px;
  }

  .client-login__showcase-subline {
    font-size: 13px;
  }

  .client-login__topbar {
    display: none;
  }

  .client-login__panel {
    min-height: auto;
    padding: 28px 24px 24px;
    border-left: 0;
  }

  .client-login__stage {
    padding: 8px 0 24px;
    align-items: flex-start;
  }
}

@media (prefers-reduced-motion: reduce) {
  .client-login__content {
    animation: none;
  }

  .client-login__mode-switch button,
  .client-login__field :deep(.ant-input-affix-wrapper),
  .client-login__submit,
  .client-login__language--desktop :deep(.ant-dropdown-trigger),
  .client-login__language--mobile :deep(.ant-dropdown-trigger) {
    transition: none;
  }
}
</style>
