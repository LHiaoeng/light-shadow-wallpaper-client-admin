export const TAG_COLOR_PRESETS = [
  { label: '默认蓝', value: 'blue', hex: '#1890ff' },
  { label: '极客蓝', value: 'geekblue', hex: '#2f54eb' },
  { label: '青色', value: 'cyan', hex: '#13c2c2' },
  { label: '绿色', value: 'green', hex: '#52c41a' },
  { label: '金色', value: 'gold', hex: '#faad14' },
  { label: '橙色', value: 'orange', hex: '#fa8c16' },
  { label: '火山红', value: 'volcano', hex: '#fa541c' },
  { label: '洋红', value: 'magenta', hex: '#eb2f96' },
  { label: '紫色', value: 'purple', hex: '#722ed1' },
  { label: '石板灰', value: '#64748b', hex: '#64748b' }
] as const

export function tagDotColor(color?: string): string {
  if (!color) return '#bfbfbf'
  const preset = TAG_COLOR_PRESETS.find(item => item.value === color)
  return preset ? preset.hex : color
}

export interface SysTagGroupVO {
  id: number
  name: string
  bizTypes: string[]
  global: boolean
  sortOrder: number
  enabled: boolean
  remarks?: string
  tagCount: number
  bindingCount: number
  updateTime?: string
}

export interface SysTagGroupDTO {
  id?: number
  name: string
  bizTypes: string[]
  sortOrder: number
  enabled: boolean
  remarks?: string
}

export interface SysTagVO {
  id: number
  groupId: number
  groupName: string
  groupEnabled: boolean
  groupBizTypes: string[]
  name: string
  color?: string
  sortOrder: number
  enabled: boolean
  remarks?: string
  bindingCount: number
  updateTime?: string
}

export interface SysTagDTO {
  id?: number
  groupId?: number
  name: string
  color?: string
  sortOrder: number
  enabled: boolean
  remarks?: string
}

export interface SysTagQuery {
  groupId?: number
  name?: string
  bizType?: string
  enabled?: boolean
}

export interface TagItemVO {
  id: number
  groupId: number
  groupName: string
  name: string
  color?: string
  sortOrder: number
  enabled: boolean
  groupEnabled: boolean
}

export interface TagOptionGroupVO {
  id: number
  name: string
  bizTypes: string[]
  global: boolean
  sortOrder: number
  enabled: boolean
  tags: TagItemVO[]
}
