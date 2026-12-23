import { renderToStaticMarkup } from 'react-dom/server'

import { describe, expect, it } from 'vitest'

import { Button, CakeProvider } from '../src'
import { serializeThemePackage, themePackageFromPreset } from '../src/theme'

describe('CakeProvider themePackage', () => {
  it('server-renders both package modes and uses the package palette on the consumer', () => {
    const pkg = themePackageFromPreset('flame', { id: 'my-flame', name: '晨焰' })
    pkg.modes.light.tokens['--cake-primary'] = '#3366cc'
    pkg.modes.light.tokens['--cake-primary-hover'] = '#2255aa'
    const darkHtml = renderToStaticMarkup(
      <CakeProvider themePackage={pkg} mode="dark" locale="zh-CN">
        <Button variant="primary">保存</Button>
      </CakeProvider>
    )
    expect(darkHtml).toContain('data-theme="package"')
    expect(darkHtml).toContain('data-mode="dark"')
    expect(darkHtml).toContain('data-cake-theme-config="true"')
    expect(darkHtml).toContain('--cake-config-dark-primary:#c52d4f')
    expect(darkHtml).toContain('--cake-config-dark-bg:#211014')
    const lightHtml = renderToStaticMarkup(
      <CakeProvider themePackage={pkg} mode="light">
        <Button variant="primary">保存</Button>
      </CakeProvider>
    )
    expect(lightHtml).toContain('data-mode="light"')
    expect(lightHtml).toContain('--cake-config-light-primary:#3366cc')
    expect(lightHtml).toContain('--cake-config-light-primary-hover:#2255aa')
    expect(lightHtml).toContain('--cake-config-light-bg:#fcf2f3')
  })

  it('accepts serialized JSON and lets explicit config take precedence', () => {
    const pkg = themePackageFromPreset('grape', { id: 'grape-json', name: 'Grape JSON' })
    const fromJson = renderToStaticMarkup(<CakeProvider themePackage={serializeThemePackage(pkg)} mode="light" />)
    expect(fromJson).toContain('--cake-config-light-primary:' + pkg.modes.light.tokens['--cake-primary'])
    expect(fromJson).toContain('data-theme="package"')
    const config = {
      version: 2 as const,
      scheme: 'custom' as const,
      customColor: '#336699',
      options: {},
    }
    const explicit = renderToStaticMarkup(<CakeProvider themePackage={pkg} config={config} mode="light" />)
    expect(explicit).toContain('data-theme="custom"')
    expect(explicit).not.toContain('data-theme="package"')
  })
})
