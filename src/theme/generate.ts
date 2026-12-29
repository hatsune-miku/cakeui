import { compositeLegacy, deepInk, foregroundFor, luminance, mix, readable, strengthen, themeContrast } from './color'
import { resolveThemeOptions, validateThemeConfig } from './config'
import { legacyPalettes } from './legacy'
import { generateThemePackage } from './package'
import { resolveThemePreset } from './presets'
import type {
  GeneratedTheme,
  ResolvedThemeMode,
  ThemeColorPair,
  ThemeConfig,
  ThemeContrastIssue,
  ThemePairName,
  ThemeTextRole,
} from './types'

type Pairs = GeneratedTheme['pairs']
type Variables = GeneratedTheme['variables']
const strongPairs = ['accent', 'accentHover', 'accentActive'] as const
function pair(background: string, foreground: string): ThemeColorPair {
  return { background, foreground }
}
function accessiblePair(background: string, foreground = foregroundFor(background)): ThemeColorPair {
  return pair(readable(background, foreground), foreground)
}
/** One ink for a whole state family, so text never changes polarity between rest, hover and press. */
function familyInk(ink: string, backgrounds: readonly string[]): string {
  for (const background of backgrounds) ink = strengthen(ink, background) ?? ink
  return ink
}
/** Light and dark values of one recipe entry. */
type ModePair = readonly [light: string, dark: string]
interface Recipe {
  canvas: ModePair
  text: ModePair
  /** Strong fill deep enough for white text, so the primary button never pairs a mid tone with black. */
  fill: ModePair
  /** Hand-picked neutrals that replace the ones derived from the canvas. */
  neutrals?: Record<'surface' | 'raised' | 'input' | 'muted' | 'soft', ModePair>
  status?: Record<'success' | 'warning' | 'danger', string>
  /** Final values for variables whose shape, not just color, belongs to the preset. */
  variables?: Record<`--cake-${string}`, ModePair>
}
const jellyLine: ModePair = ['#d8cbfb', '#4a3d86']
const jellyDrop: ModePair = ['#c4b2f6', '#0b0819']
function jellyShadow(depth: number): ModePair {
  const [light, dark] = [0, 1].map((mode) => `0 0 0 3px ${jellyLine[mode]}, 0 ${depth}px 0 3px ${jellyDrop[mode]}`)
  return [light, dark]
}
// These recipes hand-tune tinted neutrals and strong fills instead of using the generic derivation.
// Flame takes its ice-pink canvas, plum ink and berry primary from the Firefox palette it records.
const recipes: Partial<Record<ThemeConfig['scheme'], Recipe>> = {
  dousha: { canvas: ['#fff5f2', '#272123'], text: ['#2e2528', '#f6eff0'], fill: ['#9a6470', '#74525a'] },
  'dousha-classic': { canvas: ['#f4f6ee', '#202520'], text: ['#232a22', '#eef2ea'], fill: ['#5f7356', '#52654a'] },
  // Firefox: #fcf2f3 page, #211014 ink, #ed566e highlight seed, #c52d4f strong berry fill.
  flame: { canvas: ['#fcf2f3', '#211014'], text: ['#211014', '#fcf2f3'], fill: ['#c52d4f', '#c52d4f'] },
  // Sticker-like lavender world of the reference artwork: white cards, thick soft outlines and hard drops.
  jelly: {
    canvas: ['#f7f4ff', '#161228'],
    text: ['#2c2546', '#ece8ff'],
    fill: ['#6a4fe0', '#7458ea'],
    neutrals: {
      surface: ['#ffffff', '#221c3b'],
      raised: ['#ffffff', '#2a2349'],
      input: ['#ffffff', '#2a2349'],
      // Dark enough to stay readable on the pastel blobs behind the page, not just on the canvas.
      muted: ['#5f577c', '#b3abd3'],
      soft: ['#e7dffd', '#3a2e72'],
    },
    status: { success: '#0b7d75', warning: '#936600', danger: '#cf3560' },
    variables: {
      '--cake-line': jellyLine,
      '--cake-edge': ['inset 0 0 0 3px var(--cake-line)', 'inset 0 0 0 3px var(--cake-line)'],
      '--cake-shadow': jellyShadow(8),
      '--cake-backdrop': ['#2c254652', '#0b0819a8'],
      '--cake-choice-border': [
        '3px solid color-mix(in srgb, var(--cake-primary) 70%, transparent)',
        '3px solid color-mix(in srgb, var(--cake-accent) 70%, transparent)',
      ],
      '--cake-choice-radius': ['10px', '10px'],
    },
  },
}
function derivedPairs(seed: string, mode: ResolvedThemeMode, scheme: ThemeConfig['scheme']): Pairs {
  const dark = mode === 'dark'
  const index = dark ? 1 : 0
  const recipe = recipes[scheme]
  const neutral = dark ? '#101217' : '#ffffff'
  const canvas = recipe
    ? recipe.canvas[index]
    : scheme === 'grape'
      ? dark
        ? '#231f22'
        : '#faf7f9'
      : mix(seed, neutral, dark ? 0.91 : 0.96)
  const text = recipe ? recipe.text[index] : dark ? '#f4f3f7' : '#25232a'
  const surface = recipe?.neutrals?.surface[index] ?? mix(canvas, '#ffffff', dark ? 0.045 : 0.55)
  const raised = recipe?.neutrals?.raised[index] ?? mix(canvas, '#ffffff', dark ? 0.085 : 0.85)
  const input = recipe?.neutrals?.input[index] ?? mix(canvas, '#ffffff', dark ? 0.07 : 0.8)
  const inputHover = mix(input, dark ? '#ffffff' : seed, dark ? 0.035 : 0.04)
  const fill = recipe ? recipe.fill[index] : dark ? mix(seed, '#101217', 0.35) : seed
  const ink = foregroundFor(fill)
  // White text on a light page reads as pressed when the fill deepens; lightening would erode its contrast.
  const toward = ink === '#ffffff' && !(recipe && !dark) ? '#ffffff' : '#000000'
  const hover = mix(fill, toward, 0.08)
  const active = mix(fill, toward, 0.15)
  const soft = recipe?.neutrals?.soft[index] ?? mix(seed, canvas, dark ? 0.77 : 0.83)
  const softHover = recipe?.neutrals ? mix(soft, seed, 0.12) : mix(seed, canvas, dark ? 0.67 : 0.73)
  let muted = recipe?.neutrals?.muted[index] ?? mix(text, canvas, 0.35)
  for (const background of [canvas, surface, raised, input, inputHover]) muted = readable(muted, background)
  const result: Pairs = {
    canvas: pair(canvas, readable(text, canvas)),
    surface: pair(surface, readable(text, surface)),
    surfaceRaised: pair(raised, readable(text, raised)),
    muted: pair(canvas, muted),
    input: pair(input, readable(text, input)),
    inputHover: pair(inputHover, readable(text, inputHover)),
    inputActive: pair(input, readable(text, input)),
    button: pair(mix(input, text, 0.05), text),
    buttonHover: pair(mix(inputHover, text, 0.05), text),
    buttonActive: pair(soft, readable(seed, soft)),
    // The neutral ink only decides polarity and the fills; the text below carries the seed's hue.
    accent: accessiblePair(fill, ink),
    accentHover: accessiblePair(hover, ink),
    accentActive: accessiblePair(active, ink),
    accentSoft: pair(soft, readable(seed, soft)),
    accentSoftHover: pair(softHover, readable(seed, softHover)),
    selected: pair(soft, readable(seed, soft)),
    disabled: pair(mix(input, canvas, 0.5), readable(muted, mix(input, canvas, 0.5))),
    success: pair('', ''),
    successHover: pair('', ''),
    warning: pair('', ''),
    warningHover: pair('', ''),
    danger: pair('', ''),
    dangerHover: pair('', ''),
  }
  for (const [name, derived] of [
    ['success', '#347747'],
    ['warning', '#936600'],
    ['danger', '#b23948'],
  ] as const) {
    const color = recipe?.status?.[name] ?? derived
    // A tinted light canvas turns opposite status hues grey (green on red bean), so recipes tint over white.
    const base = recipe && !dark ? '#ffffff' : canvas
    const bg = mix(color, base, dark ? 0.77 : 0.87)
    const hoverBg = mix(color, base, dark ? 0.67 : 0.78)
    result[name] = pair(bg, readable(dark ? mix(color, '#ffffff', 0.65) : color, bg))
    result[`${name}Hover`] = pair(hoverBg, readable(result[name].foreground, hoverBg))
  }
  const strong = strongPairs.map((name) => result[name].background)
  const strongInk = ink === '#ffffff' ? ink : familyInk(deepInk(fill), strong)
  for (const name of strongPairs) result[name] = pair(result[name].background, strongInk)
  return result
}
function legacyPairs(variables: Variables): Pairs {
  function value(name: string): string {
    let result = variables[`--cake-${name}`]
    for (let i = 0; i < 5 && result.startsWith('var('); i++) result = variables[result.slice(4, -1) as keyof Variables]
    return result
  }
  const canvas = value('bg')
  const surface = compositeLegacy(value('surface'), canvas)
  function color(name: string, under = surface) {
    return compositeLegacy(value(name), under)
  }
  const text = color('text'),
    accentInk = color('accent-ink'),
    primaryInk = color('primary-ink')
  const dangerHover = mix(color('danger-soft'), color('danger'), 0.15)
  const result: Pairs = {
    canvas: pair(canvas, text),
    surface: pair(surface, text),
    surfaceRaised: pair(color('popup'), text),
    muted: pair(canvas, color('muted')),
    input: pair(color('control'), text),
    inputHover: pair(color('control-hover'), text),
    inputActive: pair(color('control'), text),
    button: pair(mix(color('control'), text, 0.05), text),
    buttonHover: pair(mix(color('control-hover'), text, 0.05), text),
    buttonActive: pair(color('accent-soft'), accentInk),
    accent: pair(color('primary'), primaryInk),
    accentHover: pair(color('accent-hover'), primaryInk),
    accentActive: pair(color(variables['--cake-primary-active'] ? 'primary-active' : 'accent-hover'), primaryInk),
    accentSoft: pair(color('accent-soft'), accentInk),
    accentSoftHover: pair(color('accent-soft'), accentInk),
    selected: pair(surface, readable(color('accent'), surface)),
    disabled: pair(surface, mix(surface, text, 0.5)),
    success: pair(color('success-soft'), color('success')),
    warning: pair(color('warning-soft'), color('warning')),
    danger: pair(color('danger-soft'), color('danger')),
    successHover: pair(color('success-soft'), color('success')),
    warningHover: pair(color('warning-soft'), color('warning')),
    dangerHover: pair(dangerHover, readable(color('danger'), dangerHover)),
  }
  return result
}

const mapping: Record<ThemePairName, [string, string]> = {
  canvas: ['bg', 'text'],
  surface: ['surface', 'surface-text'],
  surfaceRaised: ['popup', 'popup-text'],
  muted: ['muted-background', 'muted'],
  input: ['control', 'control-text'],
  inputHover: ['control-hover', 'control-hover-text'],
  inputActive: ['control-active', 'control-active-text'],
  button: ['button', 'button-text'],
  buttonHover: ['button-hover', 'button-hover-text'],
  buttonActive: ['button-active', 'button-active-text'],
  accent: ['primary', 'primary-ink'],
  accentHover: ['primary-hover', 'primary-hover-ink'],
  accentActive: ['primary-active', 'primary-active-ink'],
  accentSoft: ['accent-soft', 'accent-ink'],
  accentSoftHover: ['accent-soft-hover', 'accent-soft-hover-ink'],
  selected: ['selected', 'selected-ink'],
  disabled: ['disabled', 'disabled-ink'],
  success: ['success-soft', 'success'],
  successHover: ['success-hover', 'success-hover-ink'],
  warning: ['warning-soft', 'warning'],
  warningHover: ['warning-hover', 'warning-hover-ink'],
  danger: ['danger-soft', 'danger'],
  dangerHover: ['danger-hover', 'danger-hover-ink'],
}
function setPair(variables: Variables, name: ThemePairName, value: ThemeColorPair) {
  const [bg, fg] = mapping[name]
  variables[`--cake-${bg}`] = value.background
  variables[`--cake-${fg}`] = value.foreground
}
/** Pure and deterministic. systemMode is supplied by the caller, never read from the DOM. */
export function generateTheme(config: ThemeConfig, systemMode: ResolvedThemeMode = 'light'): GeneratedTheme {
  const validation = validateThemeConfig(config)
  if (!validation.valid) throw new TypeError(validation.errors.join(' '))
  if (systemMode !== 'light' && systemMode !== 'dark') throw new TypeError('Invalid resolved system mode.')
  const current = validation.config,
    options = resolveThemeOptions(current)
  const mode = options.mode === 'system' ? systemMode : options.mode
  if (current.scheme === 'package') {
    if (!current.themePackage) throw new TypeError('Theme package is missing.')
    const generated = generateThemePackage(current.themePackage, mode)
    if (current.allowTextSelection) generated.variables['--cake-user-select'] = 'text'
    return generated
  }
  const legacy = current.scheme === 'blue' || current.scheme === 'pink' || current.scheme === 'gold'
  const seed = current.scheme === 'custom' ? current.customColor : resolveThemePreset(current.scheme).reference
  const old: Variables = legacy ? { ...legacyPalettes[current.scheme as keyof typeof legacyPalettes][mode] } : {}
  const pairs = legacy ? legacyPairs(old) : derivedPairs(seed, mode, current.scheme)
  const baseText = pairs.canvas.foreground
  const baseSurfaceText = pairs.surface.foreground
  const baseMuted = pairs.muted.foreground
  const dark = mode === 'dark'
  const variables: Variables = {}
  for (const name of Object.keys(mapping) as ThemePairName[]) setPair(variables, name, pairs[name])
  Object.assign(variables, {
    '--cake-base-text': baseText,
    '--cake-user-select': current.allowTextSelection ? 'text' : 'none',
    '--cake-button-edge': options.buttonBorder
      ? 'inset 0 0 0 1px color-mix(in srgb, var(--cake-base-text) 22%, transparent)'
      : 'none',
    '--cake-base-muted': baseMuted,
    '--cake-base-success': pairs.success.foreground,
    '--cake-base-warning': pairs.warning.foreground,
    '--cake-base-danger': pairs.danger.foreground,
    '--cake-accent': readable(seed, pairs.surface.background),
    '--cake-accent-hover': pairs.accentHover.background,
    '--cake-surface-strong': pairs.surfaceRaised.background,
    '--cake-hover': pairs.inputHover.background,
    '--cake-hover-subtle': pairs.inputHover.background,
    '--cake-accent-subtle': pairs.accentSoft.background,
    // Recipe presets use a quieter outline, closer to the translucent legacy lines than to a drawn border.
    '--cake-line': mix(pairs.canvas.foreground, pairs.surface.background, recipes[current.scheme] ? 0.86 : 0.72),
    '--cake-backdrop': dark ? '#00000080' : '#30394238',
    '--cake-shadow': dark ? '0 0 0 1px #ffffff14, 0 28px 80px #0005' : '0 0 0 1px #2b384514, 0 28px 80px #2b38451f',
    '--cake-shadow-strong': 'var(--cake-shadow)',
    '--cake-atmosphere': dark ? '0 28px 80px #0005' : '0 28px 80px #2b38451f',
    '--cake-atmosphere-strong': 'var(--cake-atmosphere)',
    '--cake-edge': 'inset 0 0 0 1px var(--cake-line)',
    '--cake-hairline': 'var(--cake-edge)',
    '--cake-disabled-opacity': '1',
    '--cake-disabled-background': 'var(--cake-disabled)',
    '--cake-disabled-color': 'var(--cake-disabled-ink)',
    '--cake-placeholder-opacity': '1',
    '--cake-switch-fill': 'var(--cake-primary)',
    // Finalized below against the fill each preset actually paints.
    '--cake-switch-thumb': 'var(--cake-primary-ink)',
    '--cake-check-accent': 'var(--cake-primary)',
  })
  if (legacy) {
    Object.assign(variables, old, {
      '--cake-surface-text': 'var(--cake-text)',
      '--cake-popup-text': 'var(--cake-text)',
      '--cake-control-text': 'var(--cake-text)',
      '--cake-control-hover-text': 'var(--cake-text)',
      '--cake-control-active-text': 'var(--cake-text)',
      '--cake-control-active': 'var(--cake-control)',
      '--cake-primary-hover': 'var(--cake-accent-hover)',
      '--cake-primary-active': old['--cake-primary-active'] ?? 'var(--cake-accent-hover)',
      '--cake-primary-hover-ink': 'var(--cake-primary-ink)',
      '--cake-primary-active-ink': 'var(--cake-primary-ink)',
      '--cake-accent-soft-hover': 'var(--cake-accent-soft)',
      '--cake-accent-soft-hover-ink': 'var(--cake-accent-ink)',
      '--cake-selected': 'var(--cake-surface)',
      '--cake-selected-ink': pairs.selected.foreground,
      '--cake-disabled-opacity': 'initial',
      '--cake-disabled-background': 'initial',
      '--cake-disabled-color': 'initial',
      '--cake-placeholder-opacity': '0.85',
      '--cake-switch-fill': 'var(--cake-accent)',
      '--cake-check-accent': 'var(--cake-accent)',
    })
  }
  // Switch thumbs and selection marks are control graphics, not customizable text. Judge them
  // against the fill actually painted: recipes use their strong primary, while legacy presets fill
  // with the accent token. Blue and gold reverse that accent from deep ink in light to pastel in
  // dark, so their dark switch/checkbox mark must come from the paired light-palette accent ink.
  const switchFill = legacy
    ? compositeLegacy(variables['--cake-accent'], pairs.canvas.background)
    : pairs.accent.background
  variables['--cake-switch-thumb'] =
    themeContrast('#ffffff', switchFill) >= 3
      ? '#ffffff'
      : legacy
        ? legacyPalettes[current.scheme as keyof typeof legacyPalettes].light['--cake-accent-ink']
        : pairs.accent.foreground
  const foreground = options.foreground
  const threshold = current.foregroundThreshold ?? 18
  // State families share one polarity decision, made on their resting background.
  const roles: Record<ThemeTextRole, readonly (readonly ThemePairName[])[]> = {
    body: [['canvas'], ['surface'], ['surfaceRaised'], ['muted'], ['disabled']],
    button: [['button', 'buttonHover', 'buttonActive']],
    primary: [strongPairs],
    selected: [['accentSoft', 'accentSoftHover'], ['selected']],
    input: [['input', 'inputHover', 'inputActive']],
    status: [
      ['success', 'successHover'],
      ['warning', 'warningHover'],
      ['danger', 'dangerHover'],
    ],
  }
  // Default auto keeps every palette ink and only strengthens it within its polarity. A fixed legacy
  // fill that no ink of the designed polarity can reach is a palette exception, not a reason to flip.
  const automatic = {} as Record<ThemePairName, string>
  const palette = new Set<ThemePairName>()
  for (const [role, families] of Object.entries(roles)) {
    const preference = options.textRoles?.[mode]?.[role as ThemeTextRole] ?? foreground
    for (const family of families) {
      const base = pairs[family[0]].background
      const light =
        preference === 'auto'
          ? threshold === 18
            ? undefined
            : luminance(base) * 100 < threshold
          : preference === 'light'
      for (const name of family) {
        const { background, foreground: designed } = pairs[name]
        const strengthened = strengthen(designed, background)
        automatic[name] = strengthened ?? designed
        let ink = automatic[name]
        if (light === undefined) {
          if (!strengthened) palette.add(name)
        } else if (luminance(designed) > luminance(background) !== light)
          // An explicit polarity keeps palette inks that already have it, so hierarchy survives.
          ink = light ? '#ffffff' : deepInk(base)
        else ink = designed
        pairs[name] = pair(background, ink)
        // Never rewrite fills, including translucent legacy values and aliases.
        variables[`--cake-${mapping[name][1]}`] = ink
      }
    }
  }
  for (const [name, override] of Object.entries(options.pairs?.[mode] ?? {})) {
    pairs[name as ThemePairName] = { ...override }
    automatic[name as ThemePairName] = override.foreground
    palette.delete(name as ThemePairName)
    setPair(variables, name as ThemePairName, override)
  }
  if (!legacy) {
    // Compact cards need the quiet edge used by AnyDrop, separately from the
    // stronger control outline. Composite against the final surface, including overrides.
    const hairline = mix(baseSurfaceText, pairs.surface.background, dark ? 0.95 : 0.94)
    variables['--cake-hairline'] = `inset 0 0 0 1px ${hairline}`
  }
  // Every theme paints its own selection controls: a native control ignores the palette, and on
  // dark schemes it can fall back to a bright white box. The off state needs a visible thumb too.
  const offThumb = dark ? baseText : '#ffffff'
  Object.assign(variables, {
    '--cake-switch-off-fill': readable(mix(pairs.surface.background, baseMuted, 0.55), offThumb, 3),
    '--cake-switch-off-thumb': offThumb,
    '--cake-choice-appearance': 'none',
    '--cake-choice-border': '1px solid color-mix(in srgb, var(--cake-base-muted) 70%, transparent)',
    '--cake-choice-background': 'var(--cake-control)',
    '--cake-choice-fill': 'var(--cake-switch-fill)',
    '--cake-choice-ink': 'var(--cake-switch-thumb)',
    '--cake-choice-radius': '4px',
    '--cake-choice-mark': "''",
  })
  // Public semantic aliases and state pairs work with both original and computed themes.
  Object.assign(variables, {
    '--cake-color-scheme': mode,
    '--cake-accent-fill': 'var(--cake-primary)',
    '--cake-on-accent': 'var(--cake-primary-ink)',
    '--cake-border': 'var(--cake-line)',
    '--cake-focus': readable(
      legacy ? compositeLegacy(variables['--cake-accent'], pairs.canvas.background) : seed,
      pairs.input.background,
      3.1
    ),
  })
  for (const [name, values] of Object.entries(recipes[current.scheme]?.variables ?? {}))
    variables[name as keyof Variables] = values[dark ? 1 : 0]
  const contrastIssues: ThemeContrastIssue[] = []
  // Appearance controls always show the default automatic inks.
  for (const [name, [, foregroundName]] of Object.entries(mapping))
    variables[`--cake-editor-${foregroundName}`] = automatic[name as ThemePairName]
  for (const [name, colors] of Object.entries(pairs)) {
    const ratio = themeContrast(colors.background, colors.foreground)
    if (ratio < 4.5)
      contrastIssues.push({
        pair: name as ThemePairName,
        ratio,
        minimum: 4.5,
        reason: palette.has(name as ThemePairName) ? 'legacy-palette' : 'foreground-choice',
      })
  }
  return { scheme: current.scheme, mode, pairs, variables, contrastIssues }
}
