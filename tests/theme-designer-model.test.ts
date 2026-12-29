import { describe, expect, it } from 'vitest'

import {
  fieldsForTokens,
  newTemplateDraft,
  parseDesignerColor,
  recolor,
  replacePackageToken,
} from '../demo/App/components/ThemeDesigner/model'
import { type ThemePalettePreset, themePackageFromPreset, themePresets } from '../src/theme'

describe('Theme Designer editing model', () => {
  it('normalizes hex and rgb/rgba token values, including alpha', () => {
    expect(parseDesignerColor('#AbC')).toEqual({ hex: '#aabbcc', alpha: 255, value: '#aabbcc' })
    expect(parseDesignerColor('#abcd')).toEqual({ hex: '#aabbcc', alpha: 221, value: '#aabbccdd' })
    expect(parseDesignerColor('#30394238')).toEqual({ hex: '#303942', alpha: 56, value: '#30394238' })
    expect(parseDesignerColor('rgba(255, 255, 255, 0.66)')).toEqual({
      hex: '#ffffff',
      alpha: 168,
      value: '#ffffffa8',
    })
    expect(recolor('#3366CC', 128)).toBe('#3366cc80')
    expect(recolor('#3366cc', 255)).toBe('#3366cc')
    for (const invalid of [
      '',
      'red',
      '#12',
      '#ggg',
      'rgba(300,0,0,.5)',
      'rgb(1,2)',
      'var(--cake-bg)',
      'red;color:blue',
    ])
      expect(parseDesignerColor(invalid)).toBeNull()
  })

  it('offers every literal color of a modern template in the editor, with no internal aliases', () => {
    const pkg = themePackageFromPreset('flame', { id: 'draft-flame', name: 'Draft' })
    const fields = fieldsForTokens(pkg.modes.light.tokens)
    expect(fields).toHaveLength(58)
    expect(fields.map((field) => field.token)).toContain('--cake-primary')
    expect(fields.map((field) => field.token)).toContain('--cake-focus')
    expect(fields.map((field) => field.token)).toContain('--cake-backdrop')
    expect(fields.some((field) => field.token.startsWith('--cake-editor-'))).toBe(false)
    expect(fields.some((field) => field.token === '--cake-base-text')).toBe(false)
    // The three historical translucent themes expose their resolved literal subset as editable.
    for (const id of ['blue', 'pink', 'gold'] as const) {
      const legacy = themePackageFromPreset(id, { id: 'draft-' + id, name: 'Draft' })
      expect(fieldsForTokens(legacy.modes.light.tokens).length).toBeGreaterThan(40)
      expect(fieldsForTokens(legacy.modes.dark.tokens).length).toBeGreaterThan(40)
    }
  })

  it('edits only the requested mode and keeps internal mirrors coherent without touching the template', () => {
    const template = themePackageFromPreset('flame', { id: 'draft-flame', name: 'Draft' })
    const before = JSON.stringify(template)
    const primary = replacePackageToken(template, 'light', '--cake-primary', '#3366cc')
    expect(primary.modes.light.tokens['--cake-primary']).toBe('#3366cc')
    expect(primary.modes.dark.tokens['--cake-primary']).toBe('#c52d4f')
    expect(primary.modes.light.tokens['--cake-primary-ink']).toBe('#ffffff')
    expect(JSON.stringify(template)).toBe(before)

    const hover = replacePackageToken(primary, 'light', '--cake-primary-hover', '#2255aa')
    expect(hover.modes.light.tokens['--cake-primary-hover']).toBe('#2255aa')
    expect(hover.modes.light.tokens['--cake-accent-hover']).toBe('#2255aa')
    expect(hover.modes.dark.tokens['--cake-accent-hover']).toBe('#ca3e5d')

    const text = replacePackageToken(hover, 'dark', '--cake-text', '#ffeecc')
    expect(text.modes.dark.tokens['--cake-text']).toBe('#ffeecc')
    expect(text.modes.dark.tokens['--cake-base-text']).toBe('#ffeecc')
    expect(text.modes.dark.tokens['--cake-editor-text']).toBe('#ffeecc')
    expect(text.modes.light.tokens['--cake-text']).toBe('#211014')

    const input = replacePackageToken(text, 'light', '--cake-control-hover', '#abcdef')
    expect(input.modes.light.tokens['--cake-control-hover']).toBe('#abcdef')
    expect(input.modes.light.tokens['--cake-hover']).toBe('#abcdef')
    expect(input.modes.light.tokens['--cake-hover-subtle']).toBe('#abcdef')
    expect(input.modes.light.tokens['--cake-control-hover-text']).toBe('#211014')
  })

  it('does not overwrite intentionally distinct legacy tokens when editing their modern counterpart', () => {
    const pink = themePackageFromPreset('pink', { id: 'draft-pink', name: 'Draft' })
    const oldHover = pink.modes.light.tokens['--cake-hover']
    expect(oldHover).not.toBe(pink.modes.light.tokens['--cake-control-hover'])
    const edited = replacePackageToken(pink, 'light', '--cake-control-hover', '#123456')
    expect(edited.modes.light.tokens['--cake-control-hover']).toBe('#123456')
    expect(edited.modes.light.tokens['--cake-hover']).toBe(oldHover)
    expect(pink.modes.light.tokens['--cake-control-hover']).not.toBe('#123456')
  })

  it('creates an independently named draft for each built-in template', () => {
    for (const preset of themePresets.filter((item) => !item.special) as { id: ThemePalettePreset; name: string }[]) {
      const draft = newTemplateDraft(preset.id)
      expect(draft).toMatchObject({ id: 'my-' + preset.id, basedOn: preset.id })
      expect(draft.name.length).toBeGreaterThan(0)
      expect(draft.description).toContain(preset.name)
      expect(draft.modes.light.tokens).not.toBe(themePackageFromPreset(preset.id).modes.light.tokens)
    }
  })
})
