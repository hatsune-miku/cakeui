import { describe, expect, it, vi } from 'vitest'

import {
  THEME_PACKAGE_FORMAT,
  THEME_PACKAGE_VERSION,
  type ThemePackage,
  type ThemePalettePreset,
  applyTheme,
  applyThemePackage,
  builtInThemePackages,
  createThemeConfig,
  generateTheme,
  generateThemePackage,
  getBuiltInThemePackage,
  migrateThemeConfig,
  parseThemePackage,
  resetThemeScheme,
  serializeThemeConfig,
  serializeThemePackage,
  themePackageFromPreset,
  themePackageToConfig,
  themePresets,
  updateThemeConfig,
  validateThemeConfig,
  validateThemePackage,
} from '../src/theme'

const palettes = themePresets.filter((preset) => !preset.special) as { id: ThemePalettePreset; name: string }[]

function mutablePackage(id: Parameters<typeof themePackageFromPreset>[0] = 'flame'): ThemePackage {
  return themePackageFromPreset(id, { id: 'my-' + id, name: '我的主题', description: '可编辑的主题包' })
}

describe('built-in theme packages', () => {
  it('exposes every plain palette as a deeply frozen complete light/dark package', () => {
    expect(builtInThemePackages.map((pkg) => pkg.id)).toEqual(palettes.map((preset) => preset.id))
    expect(builtInThemePackages).toHaveLength(7)
    for (const preset of palettes) {
      const pkg = getBuiltInThemePackage(preset.id)
      expect(pkg.format).toBe(THEME_PACKAGE_FORMAT)
      expect(pkg.version).toBe(THEME_PACKAGE_VERSION)
      expect(pkg.name).toBe(preset.name)
      expect(pkg.basedOn).toBe(preset.id)
      expect(pkg.description?.length).toBeGreaterThan(0)
      expect(Object.keys(pkg.modes.light.tokens)).toHaveLength(111)
      expect(Object.keys(pkg.modes.dark.tokens)).toHaveLength(111)
      expect(Object.isFrozen(pkg)).toBe(true)
      expect(Object.isFrozen(pkg.modes.light.tokens)).toBe(true)
      expect((pkg.modes.light.tokens as Record<string, string>)['--cake-bg']).toMatch(/^#/)
    }
    expect(() => {
      ;(getBuiltInThemePackage('flame') as { name: string }).name = 'changed'
    }).toThrow(TypeError)
    expect(getBuiltInThemePackage('flame').name).toBe('Flame')
  })

  it('leaves the special edition out of JSON packages because its shape cannot travel with colors', () => {
    expect(() => getBuiltInThemePackage('jelly' as ThemePalettePreset)).toThrow(TypeError)
    const invalid = validateThemePackage({ ...mutablePackage(), basedOn: 'jelly' })
    expect(invalid.valid).toBe(false)
  })

  it('reapplies every built-in JSON snapshot byte-for-byte through the package API', () => {
    for (const preset of palettes)
      for (const mode of ['light', 'dark'] as const) {
        const original = generateTheme(createThemeConfig({ scheme: preset.id, mode }))
        const pkg = parseThemePackage(serializeThemePackage(getBuiltInThemePackage(preset.id)))
        const config = themePackageToConfig(pkg, { mode })
        const packaged = generateTheme(config)
        expect(packaged.scheme, `${preset.id}/${mode}`).toBe('package')
        expect(packaged.mode).toBe(mode)
        expect(packaged.variables, `${preset.id}/${mode}`).toEqual(original.variables)
        expect(packaged.pairs, `${preset.id}/${mode}`).toEqual(original.pairs)
        expect(packaged.contrastIssues, `${preset.id}/${mode}`).toEqual([])
        expect(generateThemePackage(pkg, mode)).toEqual(packaged)
      }
  })

  it('creates fresh editable copies without mutating the built-in package', () => {
    const copy = themePackageFromPreset('flame', { id: 'my-flame', name: '晨焰', description: '副本' })
    expect(copy.id).toBe('my-flame')
    expect(copy.name).toBe('晨焰')
    expect(copy.basedOn).toBe('flame')
    copy.modes.light.tokens['--cake-primary'] = '#3366cc'
    copy.modes.dark.tokens['--cake-bg'] = '#102030'
    expect(getBuiltInThemePackage('flame').modes.light.tokens['--cake-primary']).toBe('#c52d4f')
    expect(getBuiltInThemePackage('flame').modes.dark.tokens['--cake-bg']).toBe('#211014')
    expect(getBuiltInThemePackage('flame').name).toBe('Flame')
    expect(themePackageFromPreset('flame')).not.toBe(themePackageFromPreset('flame'))
    expect(() => themePackageFromPreset('unknown' as 'flame')).toThrow(/Unknown CakeUI theme/)
  })
})

describe('theme package parsing and validation', () => {
  it('round-trips canonical JSON and accepts an object, text and a UTF-8 BOM', () => {
    const pkg = mutablePackage()
    const text = serializeThemePackage(pkg)
    expect(text.endsWith('\n')).toBe(true)
    expect(text).toContain('\n  "modes": {')
    const parsed = parseThemePackage(text)
    expect(parsed).toEqual(pkg)
    expect(serializeThemePackage(parsed)).toBe(text)
    expect(parseThemePackage('\uFEFF' + text)).toEqual(pkg)
    expect(parseThemePackage({ ...pkg })).toEqual(pkg)
    expect(pkg.format).toBe(THEME_PACKAGE_FORMAT)
    expect(pkg.version).toBe(THEME_PACKAGE_VERSION)
  })

  it('reports malformed JSON, missing fields, bad colors and unsafe CSS values', () => {
    const base = mutablePackage()
    const invalidJson = validateThemePackage('{broken')
    expect(invalidJson.valid).toBe(false)
    expect(invalidJson.errors[0]).toMatch(/not valid JSON/)
    for (const input of [null, [], 'red', 42])
      expect(validateThemePackage(input as unknown).valid, String(input)).toBe(false)

    const wrongHeader = validateThemePackage({ ...base, format: 'other', version: 2, extra: true })
    expect(wrongHeader.valid).toBe(false)
    expect(wrongHeader.errors.join(' ')).toMatch(/format must be/)
    expect(wrongHeader.errors.join(' ')).toMatch(/version must be 1/)
    expect(wrongHeader.errors.join(' ')).toMatch(/Unknown theme package field: extra/)

    const wrongMeta = validateThemePackage({
      ...base,
      id: 'Bad ID!',
      name: ' ',
      description: 'x'.repeat(281),
      basedOn: 'neon',
    })
    expect(wrongMeta.valid).toBe(false)
    expect(wrongMeta.errors.join(' ')).toMatch(/id must be/)
    expect(wrongMeta.errors.join(' ')).toMatch(/name must contain/)
    expect(wrongMeta.errors.join(' ')).toMatch(/description must be/)
    expect(wrongMeta.errors.join(' ')).toMatch(/basedOn must be/)

    const wrongMode = validateThemePackage({
      ...base,
      modes: {
        ...base.modes,
        light: { ...base.modes.light, tokens: { ...base.modes.light.tokens, '--cake-color-scheme': 'dark' } },
      },
    })
    expect(wrongMode.valid).toBe(false)
    expect(wrongMode.errors.join(' ')).toMatch(/--cake-color-scheme must be "light"/)

    const missingToken = { ...base.modes.light.tokens }
    delete missingToken['--cake-primary']
    const missing = validateThemePackage({ ...base, modes: { ...base.modes, light: { tokens: missingToken } } })
    expect(missing.valid).toBe(false)
    expect(missing.errors).toContain('Missing token in light: --cake-primary.')

    const unsafe = validateThemePackage({
      ...base,
      modes: {
        ...base.modes,
        dark: { tokens: { ...base.modes.dark.tokens, '--cake-text': 'red; background: url(evil)' } },
      },
    })
    expect(unsafe.valid).toBe(false)
    expect(unsafe.errors.join(' ')).toMatch(/unsafe CSS value/)

    const unknownToken = validateThemePackage({
      ...base,
      modes: { ...base.modes, light: { tokens: { ...base.modes.light.tokens, '--cake-injected': '#fff' } } },
    })
    expect(unknownToken.valid).toBe(false)
    expect(unknownToken.errors.join(' ')).toMatch(/Unknown token in light: --cake-injected/)
  })

  it('rejects missing modes, wrong token shapes and circular or non-color pair references', () => {
    const base = mutablePackage()
    expect(validateThemePackage({ ...base, modes: { light: base.modes.light } }).valid).toBe(false)
    expect(validateThemePackage({ ...base, modes: { ...base.modes, dark: { tokens: [] } } }).valid).toBe(false)
    expect(() => parseThemePackage({ ...base, id: 'Bad ID!' })).toThrow(TypeError)

    const nonColor = validateThemePackage({
      ...base,
      modes: { ...base.modes, light: { tokens: { ...base.modes.light.tokens, '--cake-bg': 'not-a-color' } } },
    })
    expect(nonColor.valid).toBe(false)
    expect(nonColor.errors.join(' ')).toMatch(/Theme token --cake-bg is not a color/)

    const circular = validateThemePackage({
      ...base,
      modes: {
        ...base.modes,
        light: {
          tokens: { ...base.modes.light.tokens, '--cake-bg': 'var(--cake-text)', '--cake-text': 'var(--cake-bg)' },
        },
      },
    })
    expect(circular.valid).toBe(false)
    expect(circular.errors.join(' ')).toMatch(/Circular token reference/)
  })
})

describe('theme packages in configs, CSS scopes and contrast reports', () => {
  it('converts to and round-trips through version-2 ThemeConfig and keeps packages on mode updates', () => {
    const pkg = mutablePackage()
    const config = themePackageToConfig(pkg, { mode: 'light', allowTextSelection: true })
    expect(config.scheme).toBe('package')
    expect(config.themePackage).toEqual(pkg)
    expect(config.allowTextSelection).toBe(true)
    expect(validateThemeConfig(config)).toEqual({ valid: true, config, errors: [] })
    expect(generateTheme(config).variables['--cake-user-select']).toBe('text')
    expect(pkg.modes.light.tokens['--cake-user-select']).toBe('none')
    expect(migrateThemeConfig(serializeThemeConfig(config))).toEqual(config)
    expect(createThemeConfig({ themePackage: pkg, mode: 'dark' })).toMatchObject({
      scheme: 'package',
      themePackage: pkg,
    })
    const dark = updateThemeConfig(config, { mode: 'dark' })
    expect(dark.themePackage?.id).toBe(pkg.id)
    expect(generateTheme(dark).mode).toBe('dark')
    expect(generateTheme(dark).variables['--cake-bg']).toBe(pkg.modes.dark.tokens['--cake-bg'])
    const switched = updateThemeConfig(dark, { scheme: 'gold' })
    expect(switched.themePackage).toBeUndefined()
    expect(switched.scheme).toBe('gold')
    const replacement = mutablePackage('grape')
    replacement.id = 'replacement'
    const replaced = updateThemeConfig(dark, { themePackage: replacement })
    expect(replaced.scheme).toBe('package')
    expect(replaced.themePackage?.id).toBe('replacement')
    const reset = resetThemeScheme(config)
    expect(reset.scheme).toBe('custom')
    expect(reset.themePackage).toBeUndefined()
    expect(generateTheme(reset).scheme).toBe('custom')
  })

  it('rejects missing packages, stray packages and tampered serialized configs', () => {
    const pkg = mutablePackage()
    expect(() => createThemeConfig({ scheme: 'package' })).toThrow(/requires a themePackage/)
    expect(() => createThemeConfig({ scheme: 'gold', themePackage: pkg })).toThrow(/only valid with scheme/)
    const valid = themePackageToConfig(pkg)
    expect(validateThemeConfig({ ...valid, options: {} }).valid).toBe(true)
    expect(validateThemeConfig({ ...valid, themePackage: { ...pkg, version: 9 } }).valid).toBe(false)
    expect(validateThemeConfig({ ...valid, scheme: 'gold' }).valid).toBe(false)
    expect(validateThemeConfig({ ...valid, themePackage: undefined, options: {} }).valid).toBe(false)
  })

  it('applies explicit tokens without derivation and reports authored contrast problems', () => {
    const pkg = mutablePackage()
    pkg.id = 'edited'
    pkg.modes.light.tokens['--cake-bg'] = '#102030'
    pkg.modes.light.tokens['--cake-primary'] = '#ff0000'
    pkg.modes.dark.tokens['--cake-text'] = '#222222'
    const generated = generateThemePackage(pkg, 'light')
    expect(generated.variables['--cake-bg']).toBe('#102030')
    expect(generated.variables['--cake-primary']).toBe('#ff0000')
    expect(generated.pairs.canvas.background).toBe('#102030')
    expect(generated.pairs.accent.background).toBe('#ff0000')
    // Deliberately low-contrast colors remain structurally valid but are reported by generation.
    const dark = generateThemePackage(pkg, 'dark')
    expect(dark.contrastIssues.some((issue) => issue.pair === 'canvas')).toBe(true)
    expect(generated.contrastIssues.some((issue) => issue.pair === 'accent')).toBe(true)
    expect(validateThemePackage(pkg).valid).toBe(true)
  })

  it('applies and updates a package on a DOM element in explicit and system modes', () => {
    const events = new EventTarget()
    const media = {
      matches: false,
      addEventListener: events.addEventListener.bind(events),
      removeEventListener: events.removeEventListener.bind(events),
    }
    vi.stubGlobal('matchMedia', () => media)
    const element = document.createElement('div')
    const pkg = mutablePackage()
    const controller = applyThemePackage(element, pkg)
    expect(element.style.getPropertyValue('--cake-bg')).toBe(pkg.modes.light.tokens['--cake-bg'])
    expect(element.style.getPropertyValue('--cake-editor-text')).toBe(pkg.modes.light.tokens['--cake-editor-text'])
    media.matches = true
    events.dispatchEvent(new Event('change'))
    expect(element.style.getPropertyValue('--cake-bg')).toBe(pkg.modes.dark.tokens['--cake-bg'])
    controller.update(createThemeConfig({ scheme: 'flame', mode: 'dark' }))
    expect(element.style.getPropertyValue('--cake-bg')).toBe('#211014')
    controller.destroy()
    expect(element.style.getPropertyValue('--cake-bg')).toBe('')
    const direct = applyTheme(element, themePackageToConfig(pkg, { mode: 'light' }))
    expect(element.style.getPropertyValue('--cake-bg')).toBe(pkg.modes.light.tokens['--cake-bg'])
    direct.destroy()
    vi.unstubAllGlobals()
  })
})
