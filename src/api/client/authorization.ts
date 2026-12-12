import axios from 'axios'

export const OPTIONS_TIMEOUT_MS = 5000
export const HTTP_OK = 200
export const HTTP_BAD_REQUEST = 400
export const HTTP_UNAUTHORIZED = 401
export const HTTP_FORBIDDEN = 403
export const HTTP_CONFLICT = 409
export const HTTP_TOO_MANY_REQUESTS = 429

export interface ClientApiResult<T> {
  code?: number
  message?: string
  data?: T
}

export interface ClientAuthorizationOptions {
  registrationEnabled?: boolean
}

export interface ClientAuthorizationResult {
  authorizeUrl?: string
}

export interface ClientAuthorizationConfirmPayload {
  transactionId: string
  username: string
  password: string
}

export interface ClientAuthorizationRegisterPayload extends ClientAuthorizationConfirmPayload {
  captchaId: string
}

const clientAuthAxios = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true
})

export function getClientAuthorizationOptions() {
  return clientAuthAxios
    .get<ClientApiResult<ClientAuthorizationOptions>>('/client/v1/authorization/options', {
      timeout: OPTIONS_TIMEOUT_MS
    })
    .then(response => response.data)
}

export function confirmClientAuthorization(payload: ClientAuthorizationConfirmPayload) {
  return clientAuthAxios
    .post<ClientApiResult<ClientAuthorizationResult>>('/client/v1/authorization/confirm', payload)
    .then(response => response.data)
}

export function registerClientAuthorization(payload: ClientAuthorizationRegisterPayload) {
  return clientAuthAxios
    .post<ClientApiResult<ClientAuthorizationResult>>('/client/v1/authorization/register', payload)
    .then(response => response.data)
}
