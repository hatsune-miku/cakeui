/** `jelly` is a special edition: its stylesheet layer also changes shape, type and motion. */
export type ThemePreset = 'blue' | 'pink' | 'gold' | 'dousha' | 'dousha-classic' | 'grape' | 'flame' | 'jelly'
/** Presets that only change color and can be exported as JSON theme packages. */
export type ThemePalettePreset = Exclude<ThemePreset, 'jelly'>
export type ThemeScheme = ThemePreset | 'custom' | 'package'
export type ThemeMode = 'system' | 'light' | 'dark'
export type ResolvedThemeMode = 'light' | 'dark'
export type ThemeForeground = 'auto' | 'light' | 'dark'
export type ThemeTextRole = 'body' | 'button' | 'primary' | 'selected' | 'input' | 'status'
export interface ThemeComponentForeground {
  foreground: ThemeForeground
  label: string
}
export type ThemePairName =
  | 'canvas'
  | 'surface'
  | 'surfaceRaised'
  | 'muted'
  | 'input'
  | 'inputHover'
  | 'inputActive'
  | 'button'
  | 'buttonHover'
  | 'buttonActive'
  | 'accent'
  | 'accentHover'
  | 'accentActive'
  | 'accentSoft'
  | 'accentSoftHover'
  | 'selected'
  | 'disabled'
  | 'success'
  | 'successHover'
  | 'warning'
  | 'warningHover'
  | 'danger'
  | 'dangerHover'

export interface ThemeColorPair {
  background: string
  foreground: string
}
export const THEME_PACKAGE_FORMAT: 'cakeui-theme' = 'cakeui-theme'
export const THEME_PACKAGE_VERSION: 1 = 1
/** A portable snapshot of every generated theme variable in both resolved modes. */
export interface ThemePackage {
  format: typeof THEME_PACKAGE_FORMAT
  version: typeof THEME_PACKAGE_VERSION
  /** Lowercase slug. Built-in packages reuse their preset id. */
  id: string
  name: string
  description?: string
  /** Built-in palette this package was derived from, when known. */
  basedOn?: ThemePalettePreset
  modes: Record<ResolvedThemeMode, { tokens: Record<string, string> }>
}
export type ThemePackageValidation =
  { valid: true; value: ThemePackage; errors: [] } | { valid: false; value: null; errors: string[] }
export interface ThemeSchemeOptions {
  mode: ThemeMode
  foreground: ThemeForeground
  buttonBorder?: boolean
  textRoles?: Partial<Record<ResolvedThemeMode, Partial<Record<ThemeTextRole, ThemeForeground>>>>
  components?: Partial<Record<ResolvedThemeMode, Record<string, ThemeComponentForeground>>>
  /** Both members are required. Overrides are opaque colors with contrast >= 4.5. */
  pairs?: Partial<Record<ResolvedThemeMode, Partial<Record<ThemePairName, ThemeColorPair>>>>
}
export interface ThemeConfig {
  version: 2
  allowTextSelection?: boolean
  scheme: ThemeScheme
  customColor: string
  /** Complete explicit palette. Required when scheme is 'package' and applied instead of derivation. */
  themePackage?: ThemePackage
  /** Relative luminance percent, 0–100. Default 18; larger values prefer light text. */
  foregroundThreshold?: number
  options: Partial<Record<ThemeScheme, ThemeSchemeOptions>>
}
export interface ThemeConfigInput {
  allowTextSelection?: boolean
  scheme?: ThemeScheme
  customColor?: string
  /** A theme package object or its JSON text. Implies scheme 'package' unless scheme is specified. */
  themePackage?: ThemePackage | string | null
  mode?: ThemeMode
  foreground?: ThemeForeground
  buttonBorder?: boolean
  foregroundThreshold?: number
  textRoles?: ThemeSchemeOptions['textRoles']
  components?: ThemeSchemeOptions['components']
  pairs?: ThemeSchemeOptions['pairs']
}
export interface ThemePresetInfo {
  id: ThemePreset
  name: string
  reference: string
  foreground: ThemeForeground
  /** Special editions have a fixed look, fewer settings and no JSON theme package. */
  special?: boolean
}
export interface ThemeContrastIssue {
  pair: ThemePairName
  ratio: number
  minimum: number
  reason: 'legacy-palette' | 'foreground-choice'
}
export interface GeneratedTheme {
  scheme: ThemeScheme
  mode: ResolvedThemeMode
  pairs: Record<ThemePairName, ThemeColorPair>
  variables: Record<`--cake-${string}`, string>
  /** Actual legacy or explicit foreground exceptions, not a whole-page WCAG claim. */
  contrastIssues: ThemeContrastIssue[]
}
export type ThemeValidation = { valid: true; config: ThemeConfig; errors: [] } | { valid: false; errors: string[] }
export interface ThemeStorageAdapter {
  load: () => unknown | Promise<unknown>
  save: (config: ThemeConfig) => void | Promise<void>
}
export interface ThemeController {
  update: (config: ThemeConfig) => void
  destroy: () => void
}
