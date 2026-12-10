import CryptoJS from 'crypto-js/index'

const securityKey = import.meta.env.VITE_PASSWORD_SECRET_KEY
const CUSTOMER_PASSWORD_MIN_LENGTH = 8
const CUSTOMER_PASSWORD_MAX_LENGTH = 64
const GENERATED_PASSWORD_LENGTH = 12
const RANDOM_BYTE_RANGE = 256
const PASSWORD_UPPERCASE = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const PASSWORD_LOWERCASE = 'abcdefghjkmnpqrstuvwxyz'
const PASSWORD_DIGITS = '23456789'
const PASSWORD_CHARSET = PASSWORD_UPPERCASE + PASSWORD_LOWERCASE + PASSWORD_DIGITS

/**
 * 密码加密
 * @param pass
 */
export const passEncrypt = (pass: string) => {
  // 密码加密
  const key = CryptoJS.enc.Utf8.parse(securityKey)
  return CryptoJS.AES.encrypt(pass, key, {
    iv: key,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7
  }).toString()
}

/**
 * @word 要加密的内容
 * @keyWord String  服务器随机返回的关键字
 */
export function captchaEncrypt(word: string, keyWord = 'XwKsGlMcdPMEhR1B') {
  const key = CryptoJS.enc.Utf8.parse(keyWord)
  const srcs = CryptoJS.enc.Utf8.parse(word)
  const encrypted = CryptoJS.AES.encrypt(srcs, key, {
    mode: CryptoJS.mode.ECB,
    padding: CryptoJS.pad.Pkcs7
  })
  return encrypted.toString()
}

export function generateStrongPassword(): string {
  const crypto = globalThis.crypto
  if (typeof crypto?.getRandomValues !== 'function') {
    throw new Error('Web Crypto API is required to generate a secure password')
  }
  const randomByte = new Uint8Array(1)

  const randomIndex = (count: number) => {
    const limit = RANDOM_BYTE_RANGE - (RANDOM_BYTE_RANGE % count)
    let value: number
    do {
      value = crypto.getRandomValues(randomByte)[0]
    } while (value >= limit)
    return value % count
  }

  const password = [
    PASSWORD_UPPERCASE[randomIndex(PASSWORD_UPPERCASE.length)],
    PASSWORD_LOWERCASE[randomIndex(PASSWORD_LOWERCASE.length)],
    PASSWORD_DIGITS[randomIndex(PASSWORD_DIGITS.length)]
  ]
  while (password.length < GENERATED_PASSWORD_LENGTH) {
    password.push(PASSWORD_CHARSET[randomIndex(PASSWORD_CHARSET.length)])
  }

  for (let index = password.length - 1; index > 0; index--) {
    const swapIndex = randomIndex(index + 1)
    const character = password[index]
    password[index] = password[swapIndex]
    password[swapIndex] = character
  }

  return password.join('')
}

export function isStrongCustomerPassword(password: string): boolean {
  return (
    password.length >= CUSTOMER_PASSWORD_MIN_LENGTH &&
    password.length <= CUSTOMER_PASSWORD_MAX_LENGTH &&
    /[A-Za-z]/.test(password) &&
    /[0-9]/.test(password)
  )
}
