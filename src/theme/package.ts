import { normalizeThemeColor, themeContrast } from './color'
import { palettePresets } from './presets'
import { THEME_PACKAGE_FORMAT, THEME_PACKAGE_VERSION } from './types'
import type {
  GeneratedTheme,
  ResolvedThemeMode,
  ThemeColorPair,
  ThemeConfig,
  ThemeMode,
  ThemePackage,
  ThemePackageValidation,
  ThemePairName,
} from './types'

/**
 * Complete generated theme surface. The explicit allow-list is intentional: package values are
 * written to the DOM as CSS custom properties, so imported data cannot introduce new variables.
 */
const tokenNames = [
  '--cake-bg',
  '--cake-text',
  '--cake-surface',
  '--cake-surface-text',
  '--cake-popup',
  '--cake-popup-text',
  '--cake-muted-background',
  '--cake-muted',
  '--cake-control',
  '--cake-control-text',
  '--cake-control-hover',
  '--cake-control-hover-text',
  '--cake-control-active',
  '--cake-control-active-text',
  '--cake-button',
  '--cake-button-text',
  '--cake-button-hover',
  '--cake-button-hover-text',
  '--cake-button-active',
  '--cake-button-active-text',
  '--cake-primary',
  '--cake-primary-ink',
  '--cake-primary-hover',
  '--cake-primary-hover-ink',
  '--cake-primary-active',
  '--cake-primary-active-ink',
  '--cake-accent-soft',
  '--cake-accent-ink',
  '--cake-accent-soft-hover',
  '--cake-accent-soft-hover-ink',
  '--cake-selected',
  '--cake-selected-ink',
  '--cake-disabled',
  '--cake-disabled-ink',
  '--cake-success-soft',
  '--cake-success',
  '--cake-success-hover',
  '--cake-success-hover-ink',
  '--cake-warning-soft',
  '--cake-warning',
  '--cake-warning-hover',
  '--cake-warning-hover-ink',
  '--cake-danger-soft',
  '--cake-danger',
  '--cake-danger-hover',
  '--cake-danger-hover-ink',
  '--cake-base-text',
  '--cake-user-select',
  '--cake-button-edge',
  '--cake-base-muted',
  '--cake-base-success',
  '--cake-base-warning',
  '--cake-base-danger',
  '--cake-accent',
  '--cake-accent-hover',
  '--cake-surface-strong',
  '--cake-hover',
  '--cake-hover-subtle',
  '--cake-accent-subtle',
  '--cake-line',
  '--cake-backdrop',
  '--cake-shadow',
  '--cake-shadow-strong',
  '--cake-atmosphere',
  '--cake-atmosphere-strong',
  '--cake-edge',
  '--cake-hairline',
  '--cake-disabled-opacity',
  '--cake-disabled-background',
  '--cake-disabled-color',
  '--cake-placeholder-opacity',
  '--cake-switch-fill',
  '--cake-switch-thumb',
  '--cake-check-accent',
  '--cake-switch-off-fill',
  '--cake-switch-off-thumb',
  '--cake-choice-appearance',
  '--cake-choice-border',
  '--cake-choice-background',
  '--cake-choice-fill',
  '--cake-choice-ink',
  '--cake-choice-radius',
  '--cake-choice-mark',
  '--cake-color-scheme',
  '--cake-accent-fill',
  '--cake-on-accent',
  '--cake-border',
  '--cake-focus',
  '--cake-editor-text',
  '--cake-editor-surface-text',
  '--cake-editor-popup-text',
  '--cake-editor-muted',
  '--cake-editor-control-text',
  '--cake-editor-control-hover-text',
  '--cake-editor-control-active-text',
  '--cake-editor-button-text',
  '--cake-editor-button-hover-text',
  '--cake-editor-button-active-text',
  '--cake-editor-primary-ink',
  '--cake-editor-primary-hover-ink',
  '--cake-editor-primary-active-ink',
  '--cake-editor-accent-ink',
  '--cake-editor-accent-soft-hover-ink',
  '--cake-editor-selected-ink',
  '--cake-editor-disabled-ink',
  '--cake-editor-success',
  '--cake-editor-success-hover-ink',
  '--cake-editor-warning',
  '--cake-editor-warning-hover-ink',
  '--cake-editor-danger',
  '--cake-editor-danger-hover-ink',
] as const
const expectedTokens = new Set<string>(tokenNames)
const presetIds = new Set<string>(palettePresets.map((preset) => preset.id))
const packageKeys = new Set(['format', 'version', 'id', 'name', 'description', 'basedOn', 'modes'])

interface RGBA {
  r: number
  g: number
  b: number
  a: number
}

/** CSS colors found in generated tokens: hex, rgb() and rgba(). */
function rgba(value: string): RGBA | null {
  const text = value.trim()
  const hex = /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.exec(text)
  if (hex) {
    let h = hex[1]
    if (h.length <= 4) h = [...h].map((part) => part + part).join('')
    const alpha = h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: alpha }
  }
  const rgb = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i.exec(text)
  if (!rgb) return null
  const [r, g, b, a = 1] = rgb.slice(1).map(Number)
  if ([r, g, b, a].some((channel) => !Number.isFinite(channel)) || r > 255 || g > 255 || b > 255 || a > 1) return null
  return { r, g, b, a }
}
function hexColor(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('')
}
function over(foreground: RGBA, background: string): string {
  const base = rgba(background)!
  return hexColor(
    foreground.r * foreground.a + base.r * (1 - foreground.a),
    foreground.g * foreground.a + base.g * (1 - foreground.a),
    foreground.b * foreground.a + base.b * (1 - foreground.a)
  )
}
function resolveToken(tokens: Record<string, string>, name: string, seen = new Set<string>()): string {
  if (seen.has(name)) throw new TypeError(`Circular token reference: ${name}.`)
  seen.add(name)
  const value = tokens[name]
  const reference = /^var\((--cake-[a-z0-9-]+)\)$/i.exec(value)
  return reference ? resolveToken(tokens, reference[1], seen) : value
}

const pairTokens: Record<ThemePairName, readonly [string, string]> = {
  canvas: ['--cake-bg', '--cake-text'],
  surface: ['--cake-surface', '--cake-surface-text'],
  surfaceRaised: ['--cake-popup', '--cake-popup-text'],
  muted: ['--cake-muted-background', '--cake-muted'],
  input: ['--cake-control', '--cake-control-text'],
  inputHover: ['--cake-control-hover', '--cake-control-hover-text'],
  inputActive: ['--cake-control-active', '--cake-control-active-text'],
  button: ['--cake-button', '--cake-button-text'],
  buttonHover: ['--cake-button-hover', '--cake-button-hover-text'],
  buttonActive: ['--cake-button-active', '--cake-button-active-text'],
  accent: ['--cake-primary', '--cake-primary-ink'],
  accentHover: ['--cake-primary-hover', '--cake-primary-hover-ink'],
  accentActive: ['--cake-primary-active', '--cake-primary-active-ink'],
  accentSoft: ['--cake-accent-soft', '--cake-accent-ink'],
  accentSoftHover: ['--cake-accent-soft-hover', '--cake-accent-soft-hover-ink'],
  selected: ['--cake-selected', '--cake-selected-ink'],
  disabled: ['--cake-disabled', '--cake-disabled-ink'],
  success: ['--cake-success-soft', '--cake-success'],
  successHover: ['--cake-success-hover', '--cake-success-hover-ink'],
  warning: ['--cake-warning-soft', '--cake-warning'],
  warningHover: ['--cake-warning-hover', '--cake-warning-hover-ink'],
  danger: ['--cake-danger-soft', '--cake-danger'],
  dangerHover: ['--cake-danger-hover', '--cake-danger-hover-ink'],
}

/** Convert package tokens into opaque semantic pairs, compositing legacy translucent tokens. */
export function themePackagePairs(pkg: ThemePackage, mode: ResolvedThemeMode): Record<ThemePairName, ThemeColorPair> {
  const tokens = pkg.modes[mode].tokens
  const raw = (name: string) => {
    const parsed = rgba(resolveToken(tokens, name))
    if (!parsed) throw new TypeError(`Theme token ${name} is not a color.`)
    return parsed
  }
  const canvas = over(raw('--cake-bg'), '#ffffff')
  const surface = over(raw('--cake-surface'), canvas)
  const result = {} as Record<ThemePairName, ThemeColorPair>
  for (const [name, [bgToken, fgToken]] of Object.entries(pairTokens) as [ThemePairName, readonly [string, string]][]) {
    // Legacy Pink resolves its selected surface through the translucent card token; semantic
    // selection paints that card directly on the canvas rather than stacking it on itself.
    const under = name === 'canvas' ? '#ffffff' : name === 'surface' || name === 'selected' ? canvas : surface
    const background = over(raw(bgToken), under)
    const foreground = over(raw(fgToken), background)
    result[name] = { background, foreground }
  }
  return result
}

/** Structural and color validation for an imported or hand-authored package. Contrast is reported separately. */
export function validateThemePackage(input: unknown): ThemePackageValidation {
  const errors: string[] = []
  let value = input
  if (typeof value === 'string')
    try {
      value = JSON.parse(value.replace(/^\uFEFF/, ''))
    } catch (error) {
      return {
        valid: false,
        value: null,
        errors: ['Theme package is not valid JSON: ' + (error instanceof Error ? error.message : String(error))],
      }
    }
  if (value === null || typeof value !== 'object' || Array.isArray(value))
    return { valid: false, value: null, errors: ['Expected a JSON object for a theme package.'] }
  const raw = value as Record<string, unknown>
  for (const key of Object.keys(raw)) if (!packageKeys.has(key)) errors.push(`Unknown theme package field: ${key}.`)
  if (raw.format !== THEME_PACKAGE_FORMAT) errors.push(`format must be "${THEME_PACKAGE_FORMAT}".`)
  if (raw.version !== THEME_PACKAGE_VERSION) errors.push(`version must be ${THEME_PACKAGE_VERSION}.`)
  const id = typeof raw.id === 'string' ? raw.id.trim() : ''
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || id.length > 64)
    errors.push('id must be a lowercase slug of at most 64 characters (letters, digits and single hyphens).')
  const name = typeof raw.name === 'string' ? raw.name.trim() : ''
  if (!name || name.length > 80) errors.push('name must contain 1–80 characters.')
  let description: string | undefined
  if (raw.description !== undefined) {
    if (typeof raw.description !== 'string' || raw.description.trim().length > 280)
      errors.push('description must be a string of at most 280 characters.')
    else description = raw.description.trim() || undefined
  }
  let basedOn: ThemePackage['basedOn']
  if (raw.basedOn !== undefined) {
    if (typeof raw.basedOn !== 'string' || !presetIds.has(raw.basedOn))
      errors.push('basedOn must be a built-in preset id.')
    else basedOn = raw.basedOn as ThemePackage['basedOn']
  }
  const modes = raw.modes
  if (modes === null || typeof modes !== 'object' || Array.isArray(modes)) {
    errors.push('modes must contain light and dark token maps.')
    return { valid: false, value: null, errors }
  }
  const rawModes = modes as Record<string, unknown>
  for (const key of Object.keys(rawModes))
    if (key !== 'light' && key !== 'dark') errors.push(`Unknown theme package mode: ${key}.`)
  const normalizedModes = {} as ThemePackage['modes']
  for (const mode of ['light', 'dark'] as const) {
    const modeValue = rawModes[mode]
    if (modeValue === null || typeof modeValue !== 'object' || Array.isArray(modeValue)) {
      errors.push(`modes.${mode} must contain a tokens object.`)
      continue
    }
    const modeRecord = modeValue as Record<string, unknown>
    for (const key of Object.keys(modeRecord)) if (key !== 'tokens') errors.push(`Unknown modes.${mode} field: ${key}.`)
    const tokensValue = modeRecord.tokens
    if (tokensValue === null || typeof tokensValue !== 'object' || Array.isArray(tokensValue)) {
      errors.push(`modes.${mode}.tokens must be an object.`)
      continue
    }
    const rawTokens = tokensValue as Record<string, unknown>
    for (const key of Object.keys(rawTokens))
      if (!expectedTokens.has(key)) errors.push(`Unknown token in ${mode}: ${key}.`)
    const normalizedTokens: Record<string, string> = {}
    for (const token of tokenNames) {
      const entry = rawTokens[token]
      if (typeof entry !== 'string') {
        errors.push(`Missing token in ${mode}: ${token}.`)
        continue
      }
      const text = entry.trim()
      if (!text || text.length > 300)
        errors.push(`Token ${mode}.${token} must be a non-empty value of at most 300 characters.`)
      else if (/[;{}<>\\\u0000-\u001f]|url\s*\(|expression\s*\(|@import/i.test(text))
        errors.push(`Token ${mode}.${token} contains an unsafe CSS value.`)
      else normalizedTokens[token] = text
    }
    if (normalizedTokens['--cake-color-scheme'] && normalizedTokens['--cake-color-scheme'] !== mode)
      errors.push(`--cake-color-scheme must be "${mode}" in ${mode} tokens.`)
    normalizedModes[mode] = { tokens: normalizedTokens }
  }
  if (errors.length) return { valid: false, value: null, errors: [...new Set(errors)] }
  const normalized: ThemePackage = {
    format: THEME_PACKAGE_FORMAT,
    version: THEME_PACKAGE_VERSION,
    id,
    name,
    ...(description ? { description } : {}),
    ...(basedOn ? { basedOn } : {}),
    modes: normalizedModes,
  }
  try {
    for (const mode of ['light', 'dark'] as const) themePackagePairs(normalized, mode)
  } catch (error) {
    return { valid: false, value: null, errors: [error instanceof Error ? error.message : String(error)] }
  }
  return { valid: true, value: normalized, errors: [] }
}

/** Parse a JSON string or plain object into a canonical, structurally valid theme package. */
export function parseThemePackage(input: unknown): ThemePackage {
  const result = validateThemePackage(input)
  if (!result.valid) throw new TypeError(result.errors.join(' '))
  return result.value
}

/** Stable pretty-printed JSON for downloads and storage. */
export function serializeThemePackage(input: ThemePackage | string): string {
  return JSON.stringify(parseThemePackage(input), null, 2) + '\n'
}

export interface ThemePackageApplyOptions {
  mode?: ThemeMode
  allowTextSelection?: boolean
}

/** Convert a package to the existing version-2 ThemeConfig understood by Provider and applyTheme. */
export function themePackageToConfig(
  input: ThemePackage | string,
  options: ThemePackageApplyOptions = {}
): ThemeConfig {
  const pkg = parseThemePackage(input)
  const mode = options.mode ?? 'system'
  if (!['system', 'light', 'dark'].includes(mode)) throw new TypeError('Invalid theme mode.')
  const accent = normalizeThemeColor(pkg.modes.light.tokens['--cake-accent']) ?? '#cfe2f5'
  return {
    version: 2,
    scheme: 'package',
    customColor: accent,
    themePackage: pkg,
    ...(options.allowTextSelection ? { allowTextSelection: true } : {}),
    options: { package: { mode, foreground: 'auto' } },
  }
}

/** Apply the explicit tokens directly, without re-deriving any color from a seed. */
export function generateThemePackage(pkg: ThemePackage, mode: ResolvedThemeMode = 'light'): GeneratedTheme {
  if (mode !== 'light' && mode !== 'dark') throw new TypeError('Invalid resolved theme mode.')
  const valid = parseThemePackage(pkg)
  const pairs = themePackagePairs(valid, mode)
  const contrastIssues: GeneratedTheme['contrastIssues'] = []
  for (const [name, colors] of Object.entries(pairs)) {
    const ratio = themeContrast(colors.background, colors.foreground)
    if (ratio < 4.5)
      contrastIssues.push({ pair: name as ThemePairName, ratio, minimum: 4.5, reason: 'foreground-choice' })
  }
  return {
    scheme: 'package',
    mode,
    pairs,
    variables: { ...valid.modes[mode].tokens } as GeneratedTheme['variables'],
    contrastIssues,
  }
}
