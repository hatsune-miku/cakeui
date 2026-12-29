import { describe, expect, it, vi } from 'vitest'

import {
  applyTheme,
  createThemeConfig,
  createThemeStorage,
  generateTheme,
  migrateThemeConfig,
  normalizeThemeColor,
  resetThemeScheme,
  resolveThemeOptions,
  serializeThemeConfig,
  themeContrast,
  themePresets,
  updateThemeConfig,
  validateThemeConfig,
} from '../src/theme'
import { luminance, mix } from '../src/theme/color'

function polarity(pair: { background: string; foreground: string }) {
  return luminance(pair.foreground) > luminance(pair.background) ? 'light' : 'dark'
}

describe('theme colors and semantics', () => {
  it('normalizes opaque HEX and RGB without clamping invalid input', () => {
    expect(normalizeThemeColor('#aB3')).toBe('#aabb33')
    expect(normalizeThemeColor('  RGB(255, 0, 128) ')).toBe('#ff0080')
    expect(normalizeThemeColor('rgb(100% 0% 50%)')).toBe('#ff0080')
    expect(normalizeThemeColor('rgb(255 0 128)')).toBe('#ff0080')
    for (const input of [
      '',
      '#abcd',
      '#ffffffff',
      'rgba(1,2,3,1)',
      'rgb(256,0,0)',
      'rgb(-1 0 0)',
      'rgb(101% 0% 0%)',
      'rgb(20%, 0, 3)',
      'url(test)',
      'red',
      null,
      {},
    ])
      expect(normalizeThemeColor(input)).toBeNull()
    expect(themeContrast('#000', '#fff')).toBe(21)
  })

  it('keeps legacy backgrounds and chooses readable foregrounds automatically', () => {
    const pink = generateTheme(createThemeConfig({ scheme: 'pink', mode: 'light' }))
    // The AnyDrop rose stays the accent; only the filled primary deepens so its white text reaches 4.5:1.
    expect(pink.variables['--cake-accent']).toBe('#d15776')
    expect(pink.variables['--cake-primary']).toBe('#c14569')
    expect(pink.variables['--cake-surface']).toBe('rgba(255, 255, 255, 0.66)')
    const strong = ['accent', 'accentHover', 'accentActive'] as const
    for (const name of strong) expect(pink.pairs[name].foreground).toBe('#ffffff')
    // Rest, hover and press are three distinct fills.
    expect(new Set(strong.map((name) => pink.pairs[name].background)).size).toBe(3)
    // Soft rose tints carry rose text instead of the page charcoal.
    expect(pink.variables['--cake-accent-ink']).toBe('#9a3653')
    // Palette inks survive auto: warm text, quieter muted text and hued status text.
    expect(pink.variables['--cake-text']).toBe('#2a2521')
    expect(pink.variables['--cake-muted']).toBe('#746b66')
    expect(pink.variables['--cake-success']).toBe('#46654e')
    expect(pink.variables['--cake-warning']).toBe('#80602d')
    const blue = generateTheme(createThemeConfig({ scheme: 'blue', mode: 'light' }))
    expect(blue.variables['--cake-accent-soft']).toBe('#d6e7f7')
  })

  it('meets 4.5:1 on every pair of every preset by default', () => {
    for (const preset of themePresets)
      for (const mode of ['light', 'dark'] as const) {
        const { contrastIssues } = generateTheme(createThemeConfig({ scheme: preset.id, mode }))
        expect(contrastIssues, `${preset.id}/${mode}`).toEqual([])
      }
  })

  it('uses neutral control fills for ordinary buttons and the soft accent when pressed', () => {
    const schemes = [...themePresets.map((preset) => preset.id), 'custom'] as const
    for (const scheme of schemes)
      for (const mode of ['light', 'dark'] as const) {
        const { pairs, variables } = generateTheme(createThemeConfig({ scheme, mode }))
        expect(variables['--cake-button-edge']).toBe('none')
        const text = pairs.canvas.foreground
        expect(pairs.button.background).toBe(mix(pairs.input.background, text, 0.05))
        expect(pairs.buttonHover.background).toBe(mix(pairs.inputHover.background, text, 0.05))
        expect(pairs.buttonActive).toEqual(pairs.accentSoft)
      }
  })

  it('restores a saved button border per scheme and rejects invalid border settings', () => {
    const old = createThemeConfig({ scheme: 'dousha' })
    const on = updateThemeConfig(old, { buttonBorder: true })
    const saved = migrateThemeConfig(serializeThemeConfig(on))
    expect(generateTheme(saved).variables['--cake-button-edge']).toContain('inset 0 0 0 1px')
    expect(generateTheme(updateThemeConfig(saved, { scheme: 'gold' })).variables['--cake-button-edge']).toBe('none')
    expect(updateThemeConfig(saved, { buttonBorder: false })).toEqual(old)
    expect(resolveThemeOptions(resetThemeScheme(saved)).buttonBorder).toBeUndefined()
    expect(
      validateThemeConfig({ ...old, options: { dousha: { ...old.options.dousha, buttonBorder: 'false' } } }).valid
    ).toBe(false)
  })

  it('paints visible selection controls for every preset and mode', () => {
    for (const preset of themePresets)
      for (const mode of ['light', 'dark'] as const) {
        const { variables } = generateTheme(createThemeConfig({ scheme: preset.id, mode }))
        expect(variables['--cake-choice-appearance'], preset.id).toBe('none')
        expect(
          themeContrast(variables['--cake-switch-off-thumb'], variables['--cake-switch-off-fill']),
          `${preset.id}/${mode}`
        ).toBeGreaterThanOrEqual(3)
        const switchFill =
          variables['--cake-switch-fill'] === 'var(--cake-accent)'
            ? variables['--cake-accent']
            : variables['--cake-primary']
        expect(
          themeContrast(variables['--cake-switch-thumb'], switchFill),
          `${preset.id}/${mode}`
        ).toBeGreaterThanOrEqual(3)
        expect(variables['--cake-choice-ink'], `${preset.id}/${mode}`).toBe('var(--cake-switch-thumb)')
      }
    // Pink's surface is translucent and must never become the mark on its accent fill.
    for (const mode of ['light', 'dark'] as const)
      expect(generateTheme(createThemeConfig({ scheme: 'pink', mode })).variables['--cake-switch-thumb']).toBe(
        '#ffffff'
      )
  })

  it('keeps blue and gold switch and checkbox marks light in light mode and dark in dark mode', () => {
    for (const [scheme, darkInk] of [
      ['blue', '#294866'],
      ['gold', '#513b2e'],
    ] as const) {
      const light = generateTheme(createThemeConfig({ scheme, mode: 'light' })).variables
      const dark = generateTheme(createThemeConfig({ scheme, mode: 'dark' })).variables
      expect(light['--cake-switch-fill']).toBe('var(--cake-accent)')
      expect(dark['--cake-switch-fill']).toBe('var(--cake-accent)')
      expect(light['--cake-switch-thumb']).toBe('#ffffff')
      expect(dark['--cake-switch-thumb']).toBe(darkInk)
      expect(light['--cake-choice-ink']).toBe('var(--cake-switch-thumb)')
      expect(dark['--cake-choice-ink']).toBe('var(--cake-switch-thumb)')
    }
  })

  it('uses only the shadow forms CakeDesign allows', () => {
    for (const preset of themePresets)
      for (const mode of ['light', 'dark'] as const) {
        const { variables } = generateTheme(createThemeConfig({ scheme: preset.id, mode }))
        expect(variables['--cake-atmosphere'], `${preset.id}/${mode}`).toMatch(/^0 (?:0|\d{2}px) \d{2,3}px/)
        if (mode === 'dark') expect(variables['--cake-atmosphere'], preset.id).not.toContain('#2b3845')
      }
  })

  it('covers all eight presets, both background modes and every foreground choice', () => {
    expect(themePresets.map((preset) => preset.id)).toEqual([
      'blue',
      'pink',
      'gold',
      'dousha',
      'dousha-classic',
      'grape',
      'flame',
      'jelly',
    ])
    expect(themePresets.filter((preset) => preset.special).map((preset) => preset.id)).toEqual(['jelly'])
    for (const preset of themePresets)
      for (const mode of ['light', 'dark'] as const)
        for (const foreground of ['auto', 'light', 'dark'] as const) {
          const result = generateTheme(createThemeConfig({ scheme: preset.id, mode, foreground }))
          const legacy = ['blue', 'pink', 'gold'].includes(preset.id)
          if (!legacy && foreground === 'auto')
            expect(result.contrastIssues, preset.id + '/' + mode + '/' + foreground).toEqual([])
          if (foreground !== 'auto') {
            for (const name of [
              'accent',
              'accentHover',
              'accentActive',
              'accentSoft',
              'accentSoftHover',
              'selected',
            ] as const) {
              expect(polarity(result.pairs[name]), `${preset.id}/${mode}/${foreground}/${name}`).toBe(foreground)
            }
            // An explicit polarity keeps palette inks that already have it, so text hierarchy survives.
            if (foreground === (mode === 'light' ? 'dark' : 'light'))
              expect(result.pairs.muted.foreground).not.toBe(result.pairs.canvas.foreground)
          }
          // Text keeps one polarity across rest, hover and press.
          for (const family of [
            ['accent', 'accentHover', 'accentActive'],
            ['accentSoft', 'accentSoftHover'],
            ['button', 'buttonHover', 'buttonActive'],
            ['success', 'successHover'],
            ['warning', 'warningHover'],
            ['danger', 'dangerHover'],
          ] as const)
            expect(new Set(family.map((name) => polarity(result.pairs[name]))).size, family.join()).toBe(1)
          const original = generateTheme(createThemeConfig({ scheme: preset.id, mode }))
          expect(result.pairs.canvas.background).toBe(original.pairs.canvas.background)
          for (const name of Object.keys(result.pairs) as (keyof typeof result.pairs)[])
            expect(result.pairs[name].background, `${preset.id}/${mode}/${foreground}/${name}`).toBe(
              original.pairs[name].background
            )
          if (preset.id === 'dousha')
            expect(result.pairs.canvas.background).toBe(mode === 'light' ? '#fff5f2' : '#272123')
          // The green preset has its own celadon canvas instead of the red bean one.
          if (preset.id === 'dousha-classic')
            expect(result.pairs.canvas.background).toBe(mode === 'light' ? '#f4f6ee' : '#202520')
        }
  })

  it('changes only foreground variables, preserving translucent fills and legacy aliases', () => {
    const inks = new Set([
      '--cake-primary-ink',
      '--cake-primary-hover-ink',
      '--cake-primary-active-ink',
      '--cake-accent-ink',
      '--cake-accent-soft-hover-ink',
      '--cake-selected-ink',
      '--cake-switch-thumb',
      '--cake-text',
      '--cake-surface-text',
      '--cake-popup-text',
      '--cake-muted',
      '--cake-control-text',
      '--cake-control-hover-text',
      '--cake-control-active-text',
      '--cake-button-text',
      '--cake-button-hover-text',
      '--cake-button-active-text',
      '--cake-disabled-ink',
      '--cake-success',
      '--cake-success-hover-ink',
      '--cake-warning',
      '--cake-warning-hover-ink',
      '--cake-danger',
      '--cake-danger-hover-ink',
    ])
    for (const scheme of [...themePresets.map((preset) => preset.id), 'custom'] as const)
      for (const mode of ['light', 'dark'] as const) {
        const original = generateTheme(createThemeConfig({ scheme, mode, customColor: '#524396' }))
        for (const foreground of ['light', 'dark'] as const) {
          const result = generateTheme(createThemeConfig({ scheme, mode, foreground, customColor: '#524396' }))
          for (const [name, value] of Object.entries(original.variables))
            if (!inks.has(name)) expect(result.variables[name as keyof typeof result.variables], name).toBe(value)
          for (const issue of result.contrastIssues)
            if (
              ['accent', 'accentHover', 'accentActive', 'accentSoft', 'accentSoftHover', 'selected'].includes(
                issue.pair
              )
            )
              expect(issue.reason).toBe('foreground-choice')
        }
      }
  })

  it('derives readable opaque state pairs even at color gamut extremes', () => {
    const colors = [
      '#000000',
      '#ffffff',
      '#ff0000',
      '#00ff00',
      '#0000ff',
      '#00ffff',
      '#ff00ff',
      '#ffff00',
      '#fefeff',
      '#010102',
      '#b37d87',
      '#adc89e',
    ]
    for (const customColor of colors)
      for (const mode of ['light', 'dark'] as const)
        for (const foreground of ['auto', 'light', 'dark'] as const) {
          const result = generateTheme(createThemeConfig({ scheme: 'custom', customColor, mode, foreground }))
          if (foreground === 'auto') expect(result.contrastIssues, customColor + mode + foreground).toEqual([])
          const original = generateTheme(createThemeConfig({ scheme: 'custom', customColor, mode }))
          for (const name of Object.keys(result.pairs) as (keyof typeof result.pairs)[])
            expect(result.pairs[name].background).toBe(original.pairs[name].background)
          for (const pair of Object.values(result.pairs)) {
            expect(pair.background).toMatch(/^#[\da-f]{6}$/)
            if (foreground === 'auto')
              expect(themeContrast(pair.background, pair.foreground)).toBeGreaterThanOrEqual(4.5)
          }
          expect(
            new Set(['success', 'warning', 'danger'].map((name) => result.variables[`--cake-${name}-soft`])).size
          ).toBe(3)
        }
  })

  it('keeps hued inks on bean paste tints and white marks on strong fills', () => {
    for (const mode of ['light', 'dark'] as const) {
      const classic = generateTheme(createThemeConfig({ scheme: 'dousha-classic', mode }))
      // Only the strong green fill takes white text; tints stay light with deep green text.
      expect(classic.pairs.accent.foreground).toBe('#ffffff')
      expect(classic.pairs.accentHover.background).not.toBe(classic.pairs.accent.background)
      expect(classic.pairs.accentActive.background).not.toBe(classic.pairs.accentHover.background)
      for (const name of ['accentSoft', 'selected'] as const) {
        expect(polarity(classic.pairs[name]), `${mode}/${name}`).toBe(mode === 'light' ? 'dark' : 'light')
        expect(classic.pairs[name].foreground).not.toMatch(/^#(?:ffffff|161b22)$/)
      }
      const dousha = generateTheme(createThemeConfig({ scheme: 'dousha', mode }))
      expect(dousha.variables['--cake-switch-thumb']).toBe('#ffffff')
      expect(dousha.variables['--cake-accent-ink']).toBe(dousha.pairs.accentSoft.foreground)
      // A deep bean paste fill carries white text instead of near-black on a mid tone.
      expect(dousha.pairs.accent.foreground).toBe('#ffffff')
      for (const result of [classic, dousha]) {
        const [rest, hover, active] = (['accent', 'accentHover', 'accentActive'] as const).map((name) =>
          luminance(result.pairs[name].background)
        )
        // Under white text, hover and press deepen on a light page and lift on a dark one.
        if (mode === 'light') expect(rest > hover && hover > active).toBe(true)
        else expect(rest < hover && hover < active).toBe(true)
      }
    }
    // Status tints stay in their own hue on the red bean canvas instead of turning grey.
    const [red, green] = [1, 3].map((offset) =>
      parseInt(
        generateTheme(createThemeConfig({ scheme: 'dousha', mode: 'light' })).pairs.success.background.slice(
          offset,
          offset + 2
        ),
        16
      )
    )
    expect(green).toBeGreaterThan(red)
  })

  it('anchors Flame in the recorded Firefox palette in both modes', () => {
    for (const mode of ['light', 'dark'] as const) {
      const flame = generateTheme(createThemeConfig({ scheme: 'flame', mode }))
      expect(flame.contrastIssues).toEqual([])
      expect(flame.pairs.canvas.background).toBe(mode === 'light' ? '#fcf2f3' : '#211014')
      expect(flame.pairs.canvas.foreground).toBe(mode === 'light' ? '#211014' : '#fcf2f3')
      expect(flame.pairs.accent).toEqual({ background: '#c52d4f', foreground: '#ffffff' })
      expect(flame.variables['--cake-focus']).toBe('#ed566e')
      const fills = (['accent', 'accentHover', 'accentActive'] as const).map((name) => flame.pairs[name].background)
      expect(new Set(fills).size).toBe(3)
      // The ice-pink page, plum ink and berry fill stay warm in both modes.
      expect(flame.pairs.accentSoft.background).not.toBe(flame.pairs.surface.background)
      expect(polarity(flame.pairs.accentSoft)).toBe(mode === 'light' ? 'dark' : 'light')
    }
  })

  it('keeps computed card edges quieter than control outlines in light and dark themes', () => {
    for (const scheme of ['dousha', 'dousha-classic', 'grape', 'flame', 'custom'] as const)
      for (const mode of ['light', 'dark'] as const)
        for (const customColor of ['#000000', '#ffffff', '#524396']) {
          const result = generateTheme(createThemeConfig({ scheme, mode, customColor }))
          const edge = result.variables['--cake-hairline'].match(/#[\da-f]{6}$/)?.[0]
          expect(edge).toBeDefined()
          const contrast = themeContrast(edge!, result.pairs.surface.background)
          expect(contrast).toBeGreaterThan(1)
          expect(contrast).toBeLessThan(1.3)
          expect(contrast).toBeLessThan(themeContrast(result.variables['--cake-line'], result.pairs.surface.background))
          expect(themeContrast(result.variables['--cake-focus'], result.pairs.input.background)).toBeGreaterThanOrEqual(
            3
          )
        }
    const overridden = generateTheme(
      createThemeConfig({
        scheme: 'grape',
        mode: 'light',
        pairs: { light: { surface: { background: '#000000', foreground: '#ffffff' } } },
      })
    )
    const edge = overridden.variables['--cake-hairline'].match(/#[\da-f]{6}$/)![0]
    expect(themeContrast(edge, overridden.pairs.surface.background)).toBeLessThan(1.3)
  })
})

describe('theme configuration and migration', () => {
  it('remembers options per scheme and preserves custom color while resetting only the current scheme', () => {
    let config = createThemeConfig({
      scheme: 'custom',
      customColor: 'rgb(15,25,35)',
      mode: 'dark',
      foreground: 'light',
    })
    config = updateThemeConfig(config, { scheme: 'pink', mode: 'light', foreground: 'dark' })
    config = updateThemeConfig(config, { scheme: 'custom' })
    expect(config.customColor).toBe('#0f1923')
    expect(resolveThemeOptions(config)).toMatchObject({ mode: 'dark', foreground: 'light' })
    const reset = resetThemeScheme(config)
    expect(reset.customColor).toBe('#cfe2f5')
    expect(reset.options.pink).toMatchObject({ mode: 'light', foreground: 'dark' })
    expect(config.customColor).toBe('#0f1923')
    expect(migrateThemeConfig(serializeThemeConfig(config))).toEqual(config)
  })

  it('migrates old provider settings and v1 scheme settings without business fields', () => {
    expect(migrateThemeConfig({ theme: 'gold', mode: 'dark' })).toEqual(
      createThemeConfig({ scheme: 'gold', mode: 'dark' })
    )
    const migrated = migrateThemeConfig({
      version: 1,
      scheme: 'dousha-classic',
      customColor: '#f03',
      overrides: { 'dousha-classic': { foreground: 'light', tintTopbar: true }, custom: { foreground: 'dark' } },
      tintTopbar: true,
    })
    expect(migrated.scheme).toBe('dousha-classic')
    expect(migrated.customColor).toBe('#ff0033')
    expect(serializeThemeConfig(migrated)).not.toContain('tintTopbar')
    expect(migrated.options.custom?.foreground).toBe('dark')
    expect(() => migrateThemeConfig({ version: 99 })).toThrow(/version/)
    expect(() => migrateThemeConfig('{broken')).toThrow()
    expect(() => createThemeConfig({ customColor: 'transparent' })).toThrow()
    expect(validateThemeConfig({ ...createThemeConfig(), scheme: '__proto__' }).valid).toBe(false)
  })

  it('validates complete semantic pair overrides and isolates the two modes', () => {
    const config = createThemeConfig({
      scheme: 'custom',
      mode: 'system',
      pairs: { light: { accent: { background: '#123', foreground: '#fff' } } },
    })
    expect(generateTheme(config, 'light').pairs.accent).toEqual({ background: '#112233', foreground: '#ffffff' })
    expect(generateTheme(config, 'dark').pairs.accent.background).not.toBe('#112233')
    expect(() =>
      createThemeConfig({ pairs: { light: { accent: { background: '#fff', foreground: '#eee' } } } })
    ).toThrow(/contrast/)
    expect(
      validateThemeConfig({
        ...config,
        options: {
          custom: { mode: 'light', foreground: 'auto', pairs: { light: { accent: { foreground: '#fff' } } } },
        },
      }).valid
    ).toBe(false)
  })
})

describe('theme application and storage adapters', () => {
  it('removes stale overrides, follows system changes, and preserves business styles and preexisting values', () => {
    const events = new EventTarget()
    const media = {
      matches: false,
      addEventListener: events.addEventListener.bind(events),
      removeEventListener: events.removeEventListener.bind(events),
    }
    vi.stubGlobal('matchMedia', () => media)
    const element = document.createElement('div')
    element.style.setProperty('--business-spacing', '18px')
    element.style.setProperty('--cake-bg', '#123456', 'important')
    const config = createThemeConfig({
      scheme: 'custom',
      customColor: '#f03',
      pairs: { light: { accent: { background: '#112233', foreground: '#fff' } } },
    })
    const controller = applyTheme(element, config)
    expect(element.style.getPropertyValue('--cake-primary')).toBe('#112233')
    controller.update(createThemeConfig({ scheme: 'grape', mode: 'system' }))
    expect(element.style.getPropertyValue('--cake-primary')).not.toBe('#112233')
    media.matches = true
    events.dispatchEvent(new Event('change'))
    expect(element.style.getPropertyValue('--cake-color-scheme')).toBe('dark')
    expect(element.style.getPropertyValue('--business-spacing')).toBe('18px')
    element.style.setProperty('--cake-focus', '#abcdef')
    controller.destroy()
    expect(element.style.getPropertyValue('--cake-bg')).toBe('#123456')
    expect(element.style.getPropertyPriority('--cake-bg')).toBe('important')
    expect(element.style.getPropertyValue('--cake-primary')).toBe('')
    expect(element.style.getPropertyValue('--cake-focus')).toBe('#abcdef')
    expect(() => controller.update(config)).toThrow(/destroyed/)
    vi.unstubAllGlobals()
  })

  it('does not silently swallow storage failures or persist during reads', () => {
    const storage = { getItem: vi.fn(() => null), setItem: vi.fn() }
    const adapter = createThemeStorage(storage, 'example-theme')
    expect(adapter.load()).toBeNull()
    expect(storage.setItem).not.toHaveBeenCalled()
    adapter.save(createThemeConfig({ scheme: 'grape' }))
    expect(storage.setItem).toHaveBeenCalledWith('example-theme', expect.stringContaining('"scheme":"grape"'))
    storage.setItem.mockImplementation(() => {
      throw new Error('Quota')
    })
    expect(() => adapter.save(createThemeConfig())).toThrow('Quota')
  })
})

describe('foreground preferences', () => {
  it('keeps role overrides per scheme and mode, and threshold global', () => {
    let config = createThemeConfig({
      scheme: 'dousha',
      mode: 'light',
      foreground: 'light',
      foregroundThreshold: 18,
      textRoles: { light: { button: 'auto', primary: 'dark' } },
      components: { light: { 'key:save': { foreground: 'dark', label: 'Save' } } },
    })
    const theme = generateTheme(config)
    expect(theme.pairs.canvas.foreground).toBe('#ffffff')
    expect(theme.pairs.button.foreground).not.toBe('#ffffff')
    expect(polarity(theme.pairs.accent)).toBe('dark')
    config = updateThemeConfig(config, { scheme: 'grape' })
    expect(resolveThemeOptions(config).textRoles).toBeUndefined()
    config = updateThemeConfig(config, { scheme: 'dousha', mode: 'dark' })
    expect(polarity(generateTheme(config).pairs.button)).toBe('light')
    expect(
      resolveThemeOptions(migrateThemeConfig(serializeThemeConfig(config))).components?.light?.['key:save'].label
    ).toBe('Save')
    expect(resetThemeScheme(config).foregroundThreshold).toBe(18)
  })

  it('moves the threshold without changing any background', () => {
    const base = createThemeConfig({ scheme: 'custom', customColor: '#888888', mode: 'light' })
    const low = generateTheme(updateThemeConfig(base, { foregroundThreshold: 0 }))
    const high = generateTheme(updateThemeConfig(base, { foregroundThreshold: 100 }))
    expect(polarity(low.pairs.accent)).toBe('dark')
    expect(high.pairs.accent.foreground).toBe('#ffffff')
    for (const name of Object.keys(low.pairs) as (keyof typeof low.pairs)[])
      expect(high.pairs[name].background).toBe(low.pairs[name].background)
    for (const name of [
      '--cake-switch-thumb',
      '--cake-base-muted',
      '--cake-base-success',
      '--cake-base-warning',
      '--cake-base-danger',
    ] as const)
      expect(high.variables[name]).toBe(low.variables[name])
    expect(high.contrastIssues.length).toBeGreaterThan(0)
  })

  it('rejects malformed overrides and unsafe identities instead of dropping preferences', () => {
    const base = createThemeConfig()
    for (const foregroundThreshold of [-1, 101, NaN, Infinity, '20'])
      expect(validateThemeConfig({ ...base, foregroundThreshold }).valid).toBe(false)
    for (const textRoles of [{ sepia: { body: 'auto' } }, { light: { unknown: 'auto' } }, { light: { body: 'red' } }])
      expect(
        validateThemeConfig({ ...base, options: { blue: { mode: 'light', foreground: 'auto', textRoles } } }).valid
      ).toBe(false)
    const components = JSON.parse('{"light":{"__proto__":{"foreground":"light","label":"x"}}}')
    expect(
      validateThemeConfig({ ...base, options: { blue: { mode: 'light', foreground: 'auto', components } } }).valid
    ).toBe(false)
  })
})
