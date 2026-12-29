import { createThemeConfig } from './config'
import { generateTheme } from './generate'
import { parseThemePackage } from './package'
import { palettePresets, resolveThemePreset } from './presets'
import { THEME_PACKAGE_FORMAT, THEME_PACKAGE_VERSION } from './types'
import type { ThemePackage, ThemePalettePreset } from './types'

const descriptions: Record<ThemePalettePreset, string> = {
  blue: '通透的蓝白配色，冷调中性表面与清晰蓝色强调。',
  pink: 'AnyDrop 玫红与柔粉基底，圆润温暖的日常界面。',
  gold: '暖金强调与暖色中性表面，像纸页一样柔和。',
  dousha: '暖粉页面、深豆沙主按钮与酒红墨色。',
  'dousha-classic': '米绿页面、深绿主按钮与青瓷般的中性色。',
  grape: '柔粉基底与低饱和葡萄紫强调。',
  flame: '取自 Firefox 当前窗口的冰粉、深莓墨字与莓红火焰。',
}

function deepFreeze<T>(value: T): Readonly<T> {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value)
    for (const child of Object.values(value as Record<string, unknown>)) deepFreeze(child)
  }
  return value
}

function buildPresetPackage(id: ThemePalettePreset): ThemePackage {
  const preset = resolveThemePreset(id)
  return parseThemePackage({
    format: THEME_PACKAGE_FORMAT,
    version: THEME_PACKAGE_VERSION,
    id,
    name: preset.name,
    description: descriptions[id],
    basedOn: id,
    modes: {
      light: { tokens: generateTheme(createThemeConfig({ scheme: id, mode: 'light' })).variables },
      dark: { tokens: generateTheme(createThemeConfig({ scheme: id, mode: 'dark' })).variables },
    },
  })
}

/** The seven built-in palettes as complete, deeply frozen JSON theme packages. Special editions are not included. */
export const builtInThemePackages: readonly Readonly<ThemePackage>[] = Object.freeze(
  palettePresets.map((preset) => deepFreeze(buildPresetPackage(preset.id)))
)

export function getBuiltInThemePackage(id: ThemePalettePreset): Readonly<ThemePackage> {
  const pkg = builtInThemePackages.find((item) => item.id === id)
  if (!pkg) throw new TypeError('Unknown CakeUI theme package: ' + id)
  return pkg
}

export interface ThemePackagePresetOptions {
  id?: string
  name?: string
  description?: string
}

/** Fresh editable copy of a built-in package, optionally rebranded as a custom template. */
export function themePackageFromPreset(id: ThemePalettePreset, options: ThemePackagePresetOptions = {}): ThemePackage {
  const base = getBuiltInThemePackage(id)
  return parseThemePackage({
    format: base.format,
    version: base.version,
    id: options.id ?? base.id,
    name: options.name ?? base.name,
    ...(options.description !== undefined
      ? { description: options.description }
      : base.description
        ? { description: base.description }
        : {}),
    basedOn: id,
    modes: {
      light: { tokens: { ...base.modes.light.tokens } },
      dark: { tokens: { ...base.modes.dark.tokens } },
    },
  })
}
