export type CloudShareProvider = 'baidu' | 'alipan'

export interface ParsedCloudShare {
  provider: CloudShareProvider
  label: string
  url: string
  code: string
}

export interface ParsedCloudShareResult {
  items: ParsedCloudShare[]
  version?: string
}

export const BAIDU_WEB_RELEASES_URL =
  'https://pan.baidu.com/disk/main#/index?category=all&path=%2Fapps%2F%E9%9D%A2%E5%8C%85%E9%9B%86%E5%A3%81%E7%BA%B8%2Freleases%2Fwindows-x64'

export const ALIPAN_WEB_RELEASES_URL =
  'https://www.alipan.com/drive/file/all/6b22618583368065fc6f4ec6a7c3586987926432'

export const WALLPAPER_OFFICIAL_SITE_URL = `https://${['wallpaper', 'breadj', 'com'].join('.')}/`

export function buildCloudWebUrl(provider: string, remotePath?: string | null): string {
  if (provider === 'baidu') {
    if (remotePath && remotePath.startsWith('/apps/')) {
      const lastSlash = remotePath.lastIndexOf('/')
      const folderPath = lastSlash > 0 ? remotePath.slice(0, lastSlash) : remotePath
      return `https://pan.baidu.com/disk/main#/index?category=all&path=${encodeURIComponent(
        folderPath
      )}`
    }
    return BAIDU_WEB_RELEASES_URL
  }
  if (provider === 'alipan') {
    return ALIPAN_WEB_RELEASES_URL
  }
  return ''
}

const SHARE_URL_PATTERN =
  /https?:\/\/(?:(?:pan|yun)\.baidu\.com|(?:www\.)?(?:alipan\.com|aliyundrive\.com))\/s\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*(?:\?[^\s，。、；：）)】》'"<>]*)?/gi

const EXTRACT_CODE_PATTERN = /(?:提取码|密码|访问码|口令)\s*[:：]?\s*([A-Za-z0-9]{4,8})/i

const VERSION_PATTERN = /(?:^|[^\d.])v?(\d+\.\d+\.\d+\.\d+)(?=$|[^\d.])/i

function stripTrailingPunctuation(rawUrl: string): string {
  return rawUrl.replace(/[，。、；：）)】》'".,;:!?]+$/g, '')
}

function detectProvider(url: string): CloudShareProvider | null {
  try {
    const host = new URL(url).hostname.toLowerCase()
    if (host === 'pan.baidu.com' || host === 'yun.baidu.com') {
      return 'baidu'
    }
    if (
      host === 'alipan.com' ||
      host === 'www.alipan.com' ||
      host === 'aliyundrive.com' ||
      host === 'www.aliyundrive.com'
    ) {
      return 'alipan'
    }
  } catch {
    return null
  }
  return null
}

function normalizeShareUrl(rawUrl: string): { cleanUrl: string; queryPwd: string } {
  try {
    const parsed = new URL(rawUrl)
    const queryPwd = parsed.searchParams.get('pwd')?.trim() || ''
    if (queryPwd) {
      parsed.searchParams.delete('pwd')
    }
    const cleanUrl = parsed.toString().replace(/\?$/, '')
    return { cleanUrl, queryPwd }
  } catch {
    return { cleanUrl: rawUrl, queryPwd: '' }
  }
}

export function parseCloudShareText(rawText: string): ParsedCloudShareResult {
  const text = rawText.trim()
  if (!text) {
    return { items: [] }
  }

  const matches: Array<{ url: string; index: number; endIndex: number }> = []
  SHARE_URL_PATTERN.lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = SHARE_URL_PATTERN.exec(text)) !== null) {
    const cleaned = stripTrailingPunctuation(match[0])
    matches.push({
      url: cleaned,
      index: match.index,
      endIndex: match.index + match[0].length
    })
  }

  const byProvider = new Map<CloudShareProvider, ParsedCloudShare>()

  matches.forEach((entry, idx) => {
    const provider = detectProvider(entry.url)
    if (!provider) {
      return
    }
    const { cleanUrl, queryPwd } = normalizeShareUrl(entry.url)
    const nextStart = idx + 1 < matches.length ? matches[idx + 1].index : text.length
    const lookahead = text.slice(entry.endIndex, Math.min(nextStart, entry.endIndex + 120))
    const codeMatch = lookahead.match(EXTRACT_CODE_PATTERN)
    const code = codeMatch?.[1]?.trim() || queryPwd

    byProvider.set(provider, {
      provider,
      label: provider === 'baidu' ? '百度网盘' : '阿里云盘',
      url: cleanUrl,
      code
    })
  })

  const versionMatch = text.match(VERSION_PATTERN)
  return {
    items: Array.from(byProvider.values()),
    version: versionMatch?.[1]
  }
}

export const MAX_CHANGELOG_FILE_BYTES = 512 * 1024

export type ParsedChangelogImport =
  | { ok: true; changelog: string; matchedVersion: boolean }
  | { ok: false; reason: string }

const MULTI_VERSION_HEADING_PATTERN = /^##\s+v?\d+\.\d+\.\d+\.\d+(?:$|\s|\()/im

function trimBlankEdgeLines(lines: string[]): string {
  let start = 0
  let end = lines.length
  while (start < end && lines[start].trim().length === 0) {
    start += 1
  }
  while (end > start && lines[end - 1].trim().length === 0) {
    end -= 1
  }
  return lines.slice(start, end).join('\n')
}

function normalizeChangelogInput(rawText: string): string {
  return rawText.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
}

export function parseChangelogFileContent(
  rawText: string,
  version?: string
): ParsedChangelogImport {
  const text = normalizeChangelogInput(rawText)
  const lines = text.split('\n')
  const hasMultiVersionHeadings = MULTI_VERSION_HEADING_PATTERN.test(text)

  if (hasMultiVersionHeadings) {
    if (!version || !/^\d+\.\d+\.\d+\.\d+$/.test(version)) {
      return {
        ok: false,
        reason: '检测到多版本 CHANGELOG.md，请先填写 4 段版本号再导入'
      }
    }
    const escapedVersion = version.replace(/\./g, '\\.')
    const heading = new RegExp(`^##\\s+v?${escapedVersion}(?:$|\\s|\\()`, 'i')
    const start = lines.findIndex(line => heading.test(line))
    if (start < 0) {
      return {
        ok: false,
        reason: `文件中未找到版本 v${version} 的更新日志章节，已保留原内容`
      }
    }
    const end = lines.findIndex((line, index) => index > start && /^##\s+/.test(line))
    const section = trimBlankEdgeLines(lines.slice(start + 1, end < 0 ? lines.length : end))
    if (!section) {
      return {
        ok: false,
        reason: `版本 v${version} 的更新日志章节为空，已保留原内容`
      }
    }
    return { ok: true, changelog: section, matchedVersion: true }
  }

  const plain = trimBlankEdgeLines(lines)
  if (!plain) {
    return { ok: false, reason: '导入的文件内容为空，已保留原内容' }
  }
  return { ok: true, changelog: plain, matchedVersion: false }
}

export function extractChangelogForVersion(rawText: string, version?: string): string {
  const parsed = parseChangelogFileContent(rawText, version)
  return parsed.ok ? parsed.changelog : ''
}

export function formatReleaseAnnouncement(version: string, changelog: string): string {
  const cleanVersion = version.trim()
  const cleanChangelog = trimBlankEdgeLines(normalizeChangelogInput(changelog).split('\n'))
  return [
    cleanVersion ? `面包集壁纸 Windows v${cleanVersion} 已发布` : '面包集壁纸 Windows 新版本已发布',
    cleanChangelog,
    `官网下载：${WALLPAPER_OFFICIAL_SITE_URL}#download`
  ]
    .filter(Boolean)
    .join('\n\n')
}
