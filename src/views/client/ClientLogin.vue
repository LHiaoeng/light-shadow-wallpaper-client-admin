<template>
  <main class="client-login">
    <header class="client-login__topbar">
      <div class="client-login__language">
        <SelectLanguage />
      </div>
    </header>

    <section class="client-login__stage">
      <div class="client-login__card">
        <header class="client-login__brand">
          <div class="client-login__brand-row">
            <img class="client-login__logo" src="@/assets/breadj-logo.svg" alt="" />
            <span class="client-login__brand-name">{{ rawI18nText('clientLogin.brand') }}</span>
          </div>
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
  display: flex;
  min-height: 100vh;
  flex-direction: column;
  overflow-x: hidden;
  background: radial-gradient(circle at 50% 0%, #fff7ee 0%, #f7f7f9 52%, #f1f3f6 100%);
}

.client-login__topbar {
  display: flex;
  width: 100%;
  min-height: 48px;
  padding: 12px 24px 0;
  align-items: center;
  justify-content: flex-end;
}

.client-login__language :deep(.ant-dropdown-trigger) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 36px;
  min-height: 36px;
  border-radius: 8px;
  color: #595959;
  transition: background-color 0.2s ease, color 0.2s ease;
}

.client-login__language :deep(.ant-dropdown-trigger:hover) {
  background-color: rgb(0 0 0 / 4%);
  color: #1f1f1f;
}

.client-login__stage {
  display: flex;
  flex: 1;
  padding: 16px 16px 40px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.client-login__card {
  width: min(416px, 100%);
  box-sizing: border-box;
  padding: 36px 32px 32px;
  border: 1px solid rgb(15 23 42 / 8%);
  border-radius: 14px;
  background: #ffffff;
  box-shadow: 0 12px 36px rgb(15 23 42 / 6%), 0 2px 6px rgb(15 23 42 / 3%);
}

.client-login__brand {
  margin-bottom: 28px;
  text-align: center;
}

.client-login__brand-row {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-bottom: 18px;
}

.client-login__logo {
  width: 48px;
  height: 48px;
  object-fit: contain;
  flex-shrink: 0;
}

.client-login__brand-name {
  color: #1f1f1f;
  font-size: 22px;
  font-weight: 600;
  letter-spacing: -0.01em;
  line-height: 1.2;
}

.client-login__brand h1 {
  margin: 0 0 8px;
  color: #1f1f1f;
  font-size: 22px;
  font-weight: 600;
  line-height: 1.35;
}

.client-login__brand p {
  margin: 0;
  color: #595959;
  font-size: 14px;
  line-height: 1.6;
}

.client-login__field {
  margin-bottom: 20px;
}

.client-login__field :deep(.ant-form-item-label > label) {
  color: #262626;
  font-size: 14px;
  font-weight: 500;
}

.client-login__field :deep(.ant-input-affix-wrapper) {
  min-height: 44px;
  border-radius: 8px;
  border-color: #d9d9d9;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.client-login__field :deep(.ant-input-affix-wrapper:hover) {
  border-color: #b8550a;
}

.client-login__field :deep(.ant-input-affix-wrapper-focused),
.client-login__field :deep(.ant-input-affix-wrapper:focus-within) {
  border-color: #b8550a;
  box-shadow: 0 0 0 2px rgb(184 85 10 / 16%);
}

.client-login__field :deep(.ant-input::placeholder) {
  color: rgb(0 0 0 / 65%);
}

.client-login__field :deep(.ant-input-prefix) {
  margin-right: 10px;
  color: rgb(0 0 0 / 38%);
}

.client-login__error {
  margin-bottom: 20px;
  border-radius: 8px;
}

.client-login__notice {
  margin-bottom: 20px;
}
.client-login__mode-switch {
  display: flex;
  gap: 8px;
  margin-bottom: 20px;
}
.client-login__mode-switch button {
  flex: 1;
  padding: 8px;
  border: 0;
  border-radius: 6px;
  background: #f5f5f5;
  color: #595959;
  cursor: pointer;
}
.client-login__mode-switch button.active {
  background: #fff1e6;
  color: #b8550a;
  font-weight: 600;
}
.client-login__hint,
.client-login__note {
  margin: -10px 0 16px;
  color: #8c8c8c;
  font-size: 12px;
  line-height: 1.5;
}
.client-login__note {
  margin-top: -4px;
}

.client-login__submit {
  width: 100%;
  height: 44px;
  margin-top: 4px;
  border-color: #b8550a;
  border-radius: 8px;
  background: #b8550a;
  color: #ffffff;
  font-size: 15px;
  font-weight: 500;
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
  border-color: #d9d9d9;
  background: #f5f5f5;
  color: rgb(0 0 0 / 45%);
}

.client-login__submit:focus-visible,
.client-login__mode-switch button:focus-visible,
.client-login__field :deep(.ant-input-affix-wrapper:focus-visible),
.client-login__language :deep(.ant-dropdown-trigger:focus-visible) {
  outline: 2px solid #b8550a;
  outline-offset: 2px;
}

.client-login__footer {
  margin-top: 20px;
  text-align: center;
}

.client-login__footer p {
  margin: 0;
  color: #8c8c8c;
  font-size: 12px;
  line-height: 1.5;
}

@media (max-width: 480px) {
  .client-login__topbar {
    padding: 8px 16px 0;
  }

  .client-login__card {
    padding: 28px 20px 24px;
    border-radius: 12px;
  }
}
</style>
