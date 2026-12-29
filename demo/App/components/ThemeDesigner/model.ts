import {
  type ResolvedThemeMode,
  type ThemePackage,
  type ThemePalettePreset,
  parseThemePackage,
  resolveThemePreset,
  themePackageFromPreset,
} from '../../../../src/theme'

export type DesignerGroupId = 'canvas' | 'controls' | 'accent' | 'status' | 'details'
export const designerGroups: readonly { id: DesignerGroupId; title: string; caption: string }[] = [
  { id: 'canvas', title: '画布与表面', caption: '页面、卡片、浮层、分隔线和文字层级' },
  { id: 'controls', title: '控件与按钮', caption: '输入框、普通按钮的三态底色与文字' },
  { id: 'accent', title: '强调与选中', caption: '主按钮、柔和强调、选中、焦点和悬停' },
  { id: 'status', title: '语义状态', caption: '成功、警告、危险各自的前景、底色和悬停' },
  { id: 'details', title: '开关图形', caption: '选择控件的轨道与滑块颜色' },
]

const grouped: Record<DesignerGroupId, readonly [token: string, label: string][]> = {
  canvas: [
    ['--cake-bg', '页面背景'],
    ['--cake-text', '页面正文'],
    ['--cake-surface', '卡片表面'],
    ['--cake-surface-text', '卡片文字'],
    ['--cake-popup', '浮层背景'],
    ['--cake-popup-text', '浮层文字'],
    ['--cake-muted-background', '弱化区域背景'],
    ['--cake-muted', '弱化文字'],
    ['--cake-line', '分隔线'],
    ['--cake-backdrop', '模态遮罩'],
  ],
  controls: [
    ['--cake-control', '输入框背景'],
    ['--cake-control-text', '输入框文字'],
    ['--cake-control-hover', '输入框悬停背景'],
    ['--cake-control-hover-text', '输入框悬停文字'],
    ['--cake-control-active', '输入框激活背景'],
    ['--cake-control-active-text', '输入框激活文字'],
    ['--cake-button', '普通按钮背景'],
    ['--cake-button-text', '普通按钮文字'],
    ['--cake-button-hover', '按钮悬停背景'],
    ['--cake-button-hover-text', '按钮悬停文字'],
    ['--cake-button-active', '按钮按下背景'],
    ['--cake-button-active-text', '按钮按下文字'],
    ['--cake-disabled', '禁用控件背景'],
    ['--cake-disabled-ink', '禁用控件文字'],
  ],
  accent: [
    ['--cake-primary', '主按钮背景'],
    ['--cake-primary-ink', '主按钮文字'],
    ['--cake-primary-hover', '主按钮悬停背景'],
    ['--cake-primary-hover-ink', '主按钮悬停文字'],
    ['--cake-primary-active', '主按钮按下背景'],
    ['--cake-primary-active-ink', '主按钮按下文字'],
    ['--cake-accent-soft', '柔和强调背景'],
    ['--cake-accent-ink', '柔和强调文字'],
    ['--cake-accent-soft-hover', '柔和强调悬停背景'],
    ['--cake-accent-soft-hover-ink', '柔和强调悬停文字'],
    ['--cake-selected', '选中项背景'],
    ['--cake-selected-ink', '选中项文字'],
    ['--cake-accent', '强调文字与图标'],
    ['--cake-accent-hover', '强调悬停背景'],
    ['--cake-accent-subtle', '轻强调底色'],
    ['--cake-hover', '轻悬停背景'],
    ['--cake-hover-subtle', '更轻悬停背景'],
    ['--cake-surface-strong', '强化表面'],
    ['--cake-focus', '焦点环'],
  ],
  status: [
    ['--cake-success-soft', '成功背景'],
    ['--cake-success', '成功文字'],
    ['--cake-success-hover', '成功悬停背景'],
    ['--cake-success-hover-ink', '成功悬停文字'],
    ['--cake-warning-soft', '警告背景'],
    ['--cake-warning', '警告文字'],
    ['--cake-warning-hover', '警告悬停背景'],
    ['--cake-warning-hover-ink', '警告悬停文字'],
    ['--cake-danger-soft', '危险背景'],
    ['--cake-danger', '危险文字'],
    ['--cake-danger-hover', '危险悬停背景'],
    ['--cake-danger-hover-ink', '危险悬停文字'],
  ],
  details: [
    ['--cake-switch-thumb', '开关选中滑块'],
    ['--cake-switch-off-fill', '开关关闭轨道'],
    ['--cake-switch-off-thumb', '开关关闭滑块'],
  ],
}
export const designerFields = designerGroups.flatMap(({ id }) =>
  grouped[id].map(([token, label]) => ({ token, label, group: id }))
)
const fieldTokens = new Set(designerFields.map((field) => field.token))

export interface DesignerColor {
  /** Opaque RGB part used by `<input type="color">`. */
  hex: string
  /** 0–255 alpha channel. */
  alpha: number
  /** Canonical lower-case output: #rrggbb, or #rrggbbaa when translucent. */
  value: string
}

/** Read the colors emitted by generateTheme: hex, rgb() and rgba(). */
export function parseDesignerColor(input: string): DesignerColor | null {
  const text = input.trim()
  const h = /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.exec(text)
  if (h) {
    let digits = h[1]
    if (digits.length <= 4) digits = [...digits].map((part) => part + part).join('')
    const alpha = digits.length === 8 ? parseInt(digits.slice(6), 16) : 255
    const base = '#' + digits.slice(0, 6).toLowerCase()
    return { hex: base, alpha, value: base + (alpha === 255 ? '' : alpha.toString(16).padStart(2, '0')) }
  }
  const m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i.exec(text)
  if (!m) return null
  const [r, g, b, a = 1] = m.slice(1).map(Number)
  if ([r, g, b, a].some((channel) => !Number.isFinite(channel)) || r > 255 || g > 255 || b > 255 || a < 0 || a > 1)
    return null
  const base = '#' + [r, g, b].map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('')
  const alpha = Math.round(a * 255)
  return { hex: base, alpha, value: base + (alpha === 255 ? '' : alpha.toString(16).padStart(2, '0')) }
}

export function recolor(hex: string, alpha: number): string {
  return (
    hex.toLowerCase() +
    (alpha >= 255
      ? ''
      : Math.max(0, Math.min(255, Math.round(alpha)))
          .toString(16)
          .padStart(2, '0'))
  )
}

/**
 * Tokens generated as literal copies of another token. Editing the visible source keeps the
 * internal base aliases and ThemeSettings editor mirrors in sync.
 */
const mirrors: Record<string, readonly string[]> = {
  '--cake-text': ['--cake-base-text', '--cake-editor-text'],
  '--cake-muted': ['--cake-base-muted', '--cake-editor-muted'],
  '--cake-success': ['--cake-base-success', '--cake-editor-success'],
  '--cake-warning': ['--cake-base-warning', '--cake-editor-warning'],
  '--cake-danger': ['--cake-base-danger', '--cake-editor-danger'],
  '--cake-surface-text': ['--cake-editor-surface-text'],
  '--cake-popup-text': ['--cake-editor-popup-text'],
  '--cake-control-text': ['--cake-editor-control-text'],
  '--cake-control-hover-text': ['--cake-editor-control-hover-text'],
  '--cake-control-active-text': ['--cake-editor-control-active-text'],
  '--cake-button-text': ['--cake-editor-button-text'],
  '--cake-button-hover-text': ['--cake-editor-button-hover-text'],
  '--cake-button-active-text': ['--cake-editor-button-active-text'],
  '--cake-primary-ink': ['--cake-editor-primary-ink'],
  '--cake-primary-hover-ink': ['--cake-editor-primary-hover-ink'],
  '--cake-primary-active-ink': ['--cake-editor-primary-active-ink'],
  '--cake-accent-ink': ['--cake-editor-accent-ink'],
  '--cake-accent-soft-hover-ink': ['--cake-editor-accent-soft-hover-ink'],
  '--cake-selected-ink': ['--cake-editor-selected-ink'],
  '--cake-disabled-ink': ['--cake-editor-disabled-ink'],
  '--cake-success-hover-ink': ['--cake-editor-success-hover-ink'],
  '--cake-warning-hover-ink': ['--cake-editor-warning-hover-ink'],
  '--cake-danger-hover-ink': ['--cake-editor-danger-hover-ink'],
  '--cake-primary-hover': ['--cake-accent-hover'],
}
/** Copies that only follow their source while the template kept them equal. */
const equalMirrors: Record<string, readonly string[]> = {
  '--cake-popup': ['--cake-surface-strong'],
  '--cake-control-hover': ['--cake-hover', '--cake-hover-subtle'],
  '--cake-accent-soft': ['--cake-accent-subtle'],
}

export function replacePackageToken(
  pkg: ThemePackage,
  mode: ResolvedThemeMode,
  token: string,
  color: string
): ThemePackage {
  const previous = pkg.modes[mode].tokens
  const old = previous[token]
  const next = parseThemePackage(pkg)
  const tokens = next.modes[mode].tokens
  tokens[token] = color
  for (const target of mirrors[token] ?? []) if (target in tokens) tokens[target] = color
  for (const target of equalMirrors[token] ?? [])
    if (target in tokens && previous[target] === old) tokens[target] = color
  return next
}

export function fieldsForTokens(tokens: Record<string, string>) {
  return designerFields.filter((field) => fieldTokens.has(field.token) && parseDesignerColor(tokens[field.token]))
}

export const maxDesignerModes = ['light', 'dark'] as const

export function newTemplateDraft(template: ThemePalettePreset): ThemePackage {
  const preset = resolveThemePreset(template)
  return themePackageFromPreset(template, {
    id: 'my-' + template,
    name: preset.name === 'Flame' ? '我的 Flame' : `我的${preset.name}`,
    description: `以 ${preset.name} 为模板的个性化配色。`,
  })
}

export const draftStorageKey = 'cakeui-theme-designer-draft'
export interface SavedDesignerDraft {
  draft: ThemePackage
  mode: ResolvedThemeMode
}
export function readSavedDraft(): SavedDesignerDraft | null {
  try {
    const raw = localStorage.getItem(draftStorageKey)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    const value = parsed as { draft?: unknown; mode?: unknown }
    const draft = parseThemePackage(value.draft)
    const mode: ResolvedThemeMode = value.mode === 'dark' ? 'dark' : 'light'
    return { draft, mode }
  } catch {
    return null
  }
}
