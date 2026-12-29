import { expect, test } from '@playwright/test'

import { themeContrast } from '../../src/theme'

test('preset and custom state colors match their foregrounds in the actual browser', async ({ page }) => {
  test.setTimeout(60000)
  await page.goto('/tests/browser/fixtures/theme/')
  const primary = page.getByTestId('primary')
  const variants = [
    'blue',
    'pink',
    'gold',
    'dousha',
    'dousha-classic',
    'grape',
    'flame',
    '#000000',
    '#ffffff',
    '#ff0000',
    '#00ff00',
    '#0000ff',
    '#fefeff',
  ]
  for (const variant of variants)
    for (const mode of ['light', 'dark']) {
      const backgrounds = new Map<string, string>()
      for (const foreground of ['auto', 'light', 'dark']) {
        await page.getByLabel('Preset', { exact: true }).selectOption(variant.startsWith('#') ? 'custom' : variant)
        if (variant.startsWith('#')) await page.getByLabel('Accent source').fill(variant)
        await page.getByLabel('Mode', { exact: true }).selectOption(mode)
        await page.getByLabel('Foreground', { exact: true }).selectOption(foreground)
        const legacy = ['blue', 'pink', 'gold'].includes(variant)
        // Choice marks are graphics: WCAG 1.4.11 asks 3:1 of them, text asks 4.5:1.
        async function check(name: string, locator = primary, minimum = 4.5) {
          const colors = await locator.evaluate((element) => {
            const css = getComputedStyle(element)
            return [css.color, css.backgroundColor]
          })
          if (foreground === 'auto') backgrounds.set(name, colors[1])
          else expect(colors[1], `${variant}/${mode}/${foreground}/${name} background`).toBe(backgrounds.get(name))
          if (foreground === 'auto' && !legacy)
            expect(
              themeContrast(colors[0], colors[1]),
              `${variant}/${mode}/${foreground}/${name}: ${colors.join(' on ')}`
            ).toBeGreaterThanOrEqual(minimum)
        }
        // Disable animation through the user's reduced-motion preference, not a test-only CSS override.
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await page.getByLabel('Preset', { exact: true }).hover()
        await check('normal')
        await primary.hover()
        await check('hover')
        await page.mouse.down()
        await check('active')
        await page.mouse.up()
        await check('selected', page.getByRole('tab', { name: 'First', exact: true }))
        if (!legacy) await check('disabled', page.getByTestId('disabled'))
        await check('inverted surface', page.getByTestId('inverted-panel'))
        await check('inverted accent surface', page.getByTestId('inverted-accent-panel'))
        for (const choice of [
          page.getByRole('checkbox', { name: 'Check', exact: true }),
          page.getByRole('radio', { name: 'Radio', exact: true }),
        ]) {
          await expect(choice).toHaveCSS('appearance', 'none')
          await check('choice mark', choice, 3)
        }
      }
    }
  await expect(page.getByTestId('nested')).toHaveAttribute('data-theme', 'blue')
})

test('switch thumbs and checked checkbox marks contrast with their actual fill in every preset', async ({ page }) => {
  await page.goto('/tests/browser/fixtures/theme/')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const presets = ['blue', 'pink', 'gold', 'dousha', 'dousha-classic', 'grape', 'flame', 'jelly'] as const
  const expected = {
    blue: { light: ['rgb(65, 107, 151)', 'rgb(255, 255, 255)'], dark: ['rgb(181, 210, 239)', 'rgb(41, 72, 102)'] },
    gold: { light: ['rgb(139, 101, 74)', 'rgb(255, 255, 255)'], dark: ['rgb(232, 200, 173)', 'rgb(81, 59, 46)'] },
  } as const
  for (const preset of presets)
    for (const mode of ['light', 'dark'] as const) {
      await page.getByLabel('Preset', { exact: true }).selectOption(preset)
      await page.getByLabel('Mode', { exact: true }).selectOption(mode)
      await page.getByLabel('Foreground', { exact: true }).selectOption('auto')
      const checkbox = page.getByRole('checkbox', { name: 'Check', exact: true })
      await expect(checkbox).toHaveCSS('appearance', 'none')
      const mark = await checkbox.evaluate((element) => {
        const style = getComputedStyle(element)
        return { foreground: style.color, background: style.backgroundColor }
      })
      const swatch = page.getByRole('switch', { name: 'Switch', exact: true })
      const toggle = await swatch.evaluate((element) => {
        const input = element.matches('input') ? element : element.querySelector('input')!
        return {
          track: getComputedStyle(input).backgroundColor,
          thumb: getComputedStyle(input, '::after').backgroundColor,
        }
      })
      expect(themeContrast(mark.foreground, mark.background), `${preset}/${mode} checkbox`).toBeGreaterThanOrEqual(3)
      expect(themeContrast(toggle.thumb, toggle.track), `${preset}/${mode} switch`).toBeGreaterThanOrEqual(3)
      expect(mark.background, `${preset}/${mode} checkbox fill`).toBe(toggle.track)
      expect(mark.foreground, `${preset}/${mode} checkbox mark`).toBe(toggle.thumb)
      if (preset === 'blue' || preset === 'gold') {
        expect([toggle.track, toggle.thumb], `${preset}/${mode}`).toEqual(expected[preset][mode])
      }
    }
})

test('focus has one managed indicator, dialogs are 32px, and forced colors retain a visible indicator', async ({
  page,
}) => {
  await page.goto('/tests/browser/fixtures/theme/')
  await page.getByRole('button', { name: 'Rename', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Rename document' })
  const input = page.getByRole('textbox', { name: 'Document name' })
  await expect(input).toBeFocused()
  await expect(input).toHaveCSS('outline-style', 'none')
  await expect(input).toHaveCSS('outline-offset', '0px')
  expect(await input.evaluate((element) => (getComputedStyle(element).boxShadow.match(/inset/g) ?? []).length)).toBe(1)
  await expect(dialog).toHaveCSS('border-radius', '32px')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Rename', exact: true })).toBeFocused()
  for (const name of ['Name', 'Description', 'Choice', 'Searchable choice']) {
    const control = page.getByRole(name.includes('choice') || name === 'Choice' ? 'combobox' : 'textbox', {
      name,
      exact: true,
    })
    await control.focus()
    await expect(control).toHaveCSS('outline-style', 'none')
  }
  await page.getByTestId('primary').focus()
  await expect(page.getByTestId('primary')).toHaveCSS('outline-style', 'none')
  await expect(page.getByTestId('primary')).toHaveCSS('box-shadow', /inset/)
  await page.getByLabel('Preset', { exact: true }).selectOption('grape')
  await page.emulateMedia({ forcedColors: 'active' })
  await page.getByRole('textbox', { name: 'Name', exact: true }).focus()
  await expect(page.getByRole('textbox', { name: 'Name', exact: true })).toHaveCSS('outline-width', '2px')
  await expect(page.getByRole('checkbox', { name: 'Check', exact: true })).toHaveCSS('appearance', 'auto')
})

test('theme modal restores previews, scopes, keyboard focus, and only persists Apply', async ({ page }) => {
  await page.goto('/tests/browser/fixtures/theme/')
  const entry = page.getByRole('button', { name: 'Theme', exact: true })
  await entry.click()
  const dialog = page.getByRole('dialog', { name: 'Theme settings' })
  await expect(dialog.getByRole('radio', { name: '蓝', exact: true })).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByTestId('scope')).toHaveAttribute('data-theme', 'pink')
  await expect(page.getByTestId('nested')).toHaveAttribute('data-theme', 'blue')
  await page.keyboard.press('Escape')
  await expect(entry).toBeFocused()
  await expect(page.getByTestId('scope')).toHaveAttribute('data-theme', 'blue')
  expect(await page.evaluate(() => localStorage.getItem('cake-theme-fixture'))).toBeNull()
  await entry.click()
  await dialog.getByRole('radio', { name: 'Custom' }).check()
  await dialog.getByRole('textbox', { name: 'HEX or RGB' }).fill('rgb(24, 60, 120)')
  await dialog.getByRole('radio', { name: 'Dark', exact: true }).check()
  await dialog.getByRole('radio', { name: 'Light text', exact: true }).check()
  await dialog.getByRole('button', { name: 'Apply', exact: true }).click()
  await expect(page.getByTestId('attempts')).toHaveText('1')
  await expect(entry).toBeFocused()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('cake-theme-fixture')!))
  expect(saved.customColor).toBe('#183c78')
  await entry.click()
  await dialog.getByRole('button', { name: 'Reset this scheme' }).click()
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).last().click()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('cake-theme-fixture')!))).toEqual(saved)
  await expect(page.getByTestId('scope')).toHaveAttribute('data-mode', 'dark')
  await expect(page.getByTestId('scope')).toHaveCSS('--business-spacing', '19px')
  await page.reload()
  await expect(page.getByTestId('scope')).toHaveAttribute('data-theme', 'custom')
})

test('failed save retains applied preview, system changes update colors, and narrow dialogs scroll', async ({
  page,
}) => {
  await page.goto('/tests/browser/fixtures/theme/')
  await page.getByRole('checkbox', { name: 'Fail saving' }).check()
  await page.getByRole('button', { name: 'Theme', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Theme settings' })
  await dialog.getByRole('radio', { name: '绿豆沙' }).check()
  await dialog.getByRole('button', { name: 'Apply', exact: true }).click()
  await expect(page.getByTestId('scope')).toHaveAttribute('data-theme', 'dousha-classic')
  await expect(page.getByTestId('error')).toHaveText('save')
  await page.getByLabel('Mode', { exact: true }).selectOption('system')
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(page.getByTestId('scope')).toHaveCSS('color-scheme', 'dark')
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(page.getByTestId('scope')).toHaveCSS('color-scheme', 'light')
  await page.setViewportSize({ width: 360, height: 480 })
  await page.getByRole('button', { name: 'Theme', exact: true }).click()
  await dialog.getByRole('radio', { name: 'Custom' }).check()
  const dimensions = await dialog.evaluate((element) => ({
    width: element.getBoundingClientRect().width,
    height: element.getBoundingClientRect().height,
    scrollHeight: element.scrollHeight,
    clientHeight: element.clientHeight,
    scrollWidth: element.scrollWidth,
    clientWidth: element.clientWidth,
  }))
  expect(dimensions.width).toBeLessThanOrEqual(336)
  expect(dimensions.height).toBeLessThanOrEqual(432)
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth)
  const body = await dialog.locator('.cake-dialog-body').evaluate((element) => ({
    scrollHeight: element.scrollHeight,
    clientHeight: element.clientHeight,
  }))
  expect(body.scrollHeight).toBeGreaterThan(body.clientHeight)
  expect(dimensions.scrollHeight).toBe(dimensions.clientHeight)
  await dialog.getByRole('button', { name: 'Apply', exact: true }).click()
  await expect(dialog).not.toBeVisible()
})

test('applying the theme preserves the dialog layout during its exit transition', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/tests/browser/fixtures/theme/')
  await page.getByRole('button', { name: 'Theme', exact: true }).click()
  const dialog = page.locator('.cake-theme-settings-dialog')
  await expect(dialog).toHaveCSS('opacity', '1')
  // Keep the exit frame visible long enough to measure it even on a busy runner.
  await dialog.evaluate((element) => element.style.setProperty('--cake-fast', '10s'))
  function sectionBounds() {
    return dialog.evaluate((element) =>
      Array.from(element.children, (section) => section.getBoundingClientRect().toJSON())
    )
  }
  const openBounds = await sectionBounds()
  await dialog.getByRole('button', { name: 'Apply', exact: true }).click()
  await expect(dialog).not.toHaveAttribute('open')
  expect(await sectionBounds()).toEqual(openBounds)
  await dialog.evaluate((element) => element.getAnimations().forEach((animation) => animation.finish()))
  await expect(dialog).toBeHidden()
})

test('thin button borders preview, cancel and persist without changing button geometry', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/tests/browser/fixtures/theme/')
  const button = page.getByRole('button', { name: 'Default', exact: true })
  const entry = page.getByRole('button', { name: 'Theme', exact: true })
  const dialog = page.getByRole('dialog', { name: 'Theme settings' })
  const border = dialog.getByRole('checkbox', { name: 'Thin borders on default buttons' })
  const bounds = await button.boundingBox()
  await expect(button).toHaveCSS('box-shadow', 'none')
  await entry.click()
  await expect(border).not.toBeChecked()
  await border.check()
  await expect(button).toHaveCSS('box-shadow', /inset/)
  await expect(page.getByTestId('primary')).toHaveCSS('box-shadow', 'none')
  expect(await button.boundingBox()).toEqual(bounds)
  await page.keyboard.press('Escape')
  await expect(button).toHaveCSS('box-shadow', 'none')
  await entry.click()
  await border.check()
  await dialog.getByRole('button', { name: 'Apply', exact: true }).click()
  await page.reload()
  await expect(button).toHaveCSS('box-shadow', /inset/)
  await entry.click()
  await expect(border).toBeChecked()
  await dialog.getByRole('button', { name: 'Reset this scheme' }).click()
  await expect(border).not.toBeChecked()
})

test('text selection previews, cancels and persists across schemes while editable text stays selectable', async ({
  page,
}) => {
  await page.goto('/tests/browser/fixtures/theme/')
  const scope = page.getByTestId('scope')
  const entry = page.getByRole('button', { name: 'Theme', exact: true })
  const dialog = page.getByRole('dialog', { name: 'Theme settings' })
  const allow = dialog.getByRole('checkbox', { name: 'Allow text selection' })
  await expect(scope).toHaveCSS('user-select', 'none')
  await expect(page.getByRole('textbox', { name: 'Name', exact: true })).toHaveCSS('user-select', 'text')
  await entry.click()
  await allow.check()
  await expect(scope).toHaveCSS('user-select', 'text')
  await page.keyboard.press('Escape')
  await expect(scope).toHaveCSS('user-select', 'none')
  await entry.click()
  await allow.check()
  await dialog.getByRole('radio', { name: '豆沙', exact: true }).check()
  await expect(allow).toBeChecked()
  await dialog.getByRole('button', { name: 'Apply', exact: true }).click()
  await page.reload()
  await expect(scope).toHaveCSS('user-select', 'text')
  await expect(page.getByTestId('nested')).toHaveCSS('user-select', 'none')
})

test('the native scrollbar appears while scrolling and hides again without reflow', async ({ page }) => {
  await page.goto('/tests/browser/fixtures/theme/')
  await page.getByRole('button', { name: 'Theme', exact: true }).click()
  const body = page.getByRole('dialog', { name: 'Theme settings' }).locator('.cake-dialog-body')
  const bounds = await body.boundingBox()
  await body.hover()
  await expect(body).toHaveCSS('--cake-scrollbar-ink', 'transparent')
  await page.mouse.wheel(0, 160)
  await expect(body).not.toHaveCSS('--cake-scrollbar-ink', 'transparent')
  await expect(body).toHaveCSS('--cake-scrollbar-ink', 'transparent')
  expect(await body.evaluate((element) => element.scrollTop)).toBeGreaterThan(0)
  expect(await body.boundingBox()).toEqual(bounds)
})

test('theme choices accept a single pointer click without moving the dialog', async ({ page }) => {
  for (const viewport of [
    { width: 1060, height: 770 },
    { width: 1060, height: 580 },
    { width: 360, height: 480 },
  ]) {
    await page.setViewportSize(viewport)
    await page.goto('/tests/browser/fixtures/theme/')
    await page.getByRole('button', { name: 'Theme', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'Theme settings' })
    const original = await dialog.boundingBox()
    const groups = dialog.getByRole('radiogroup')
    const before = await groups.evaluateAll((elements) =>
      elements.map((element) => element.getBoundingClientRect().toJSON())
    )
    // A blank click used to invalidate WebKit's fieldset/legend height and move the later choices.
    await page.mouse.click(original!.x + original!.width - 12, original!.y + original!.height / 2)
    expect(
      await groups.evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().toJSON()))
    ).toEqual(before)
    for (const name of ['葡萄', 'Custom', 'Dark', 'Light text', 'Dark text', '粉']) {
      const target = dialog.getByRole('radio', { name, exact: true })
      await target.scrollIntoViewIfNeeded()
      const bounds = (await target.boundingBox())!
      await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
      await expect(target).toBeChecked()
      expect(await dialog.boundingBox()).toEqual(original)
    }
    await dialog.evaluate((element) => element.focus())
    await expect(dialog).toHaveCSS('outline-style', 'none')
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).last().click()
  }
})

test('buttons preserve input focus when the consumer cancels mouse or pointer down', async ({ page }) => {
  await page.goto('/tests/browser/fixtures/theme/')
  const input = page.getByRole('textbox', { name: 'Keep focus', exact: true })
  await input.click()
  for (const [index, name] of ['Keep input focus', 'Keep pointer focus'].entries()) {
    await page.getByRole('button', { name, exact: true }).click()
    await expect(input).toBeFocused()
    await expect(page.getByTestId('focus-blurs')).toHaveText('0')
    await expect(page.getByTestId('focus-actions')).toHaveText(String(index + 1))
  }
})

test('pointer focus restoration has no button ring and keyboard navigation restores it', async ({
  page,
  browserName,
}) => {
  await page.goto('/tests/browser/fixtures/theme/')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const entry = page.getByRole('button', { name: 'Theme', exact: true })
  const dialog = page.getByRole('dialog', { name: 'Theme settings' })
  await entry.click()
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).last().click()
  await expect(entry).toBeFocused()
  await expect(entry).toHaveCSS('box-shadow', 'none')
  // System WebKit on macOS uses Option+Tab to include buttons in native sequential navigation.
  const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
  await page.keyboard.press(tab)
  const rename = page.getByRole('button', { name: 'Rename', exact: true })
  await expect(rename).toBeFocused()
  await expect(rename).toHaveCSS('box-shadow', /inset/)
  await page.keyboard.press('Enter')
  await page.getByRole('button', { name: 'Done', exact: true }).click()
  await expect(rename).toBeFocused()
  await expect(rename).toHaveCSS('box-shadow', 'none')
  await page.keyboard.press('Shift+' + tab)
  await expect(entry).toBeFocused()
  await expect(entry).toHaveCSS('box-shadow', /inset/)
  await page.keyboard.press('Enter')
  await page.keyboard.press('Escape')
  await expect(entry).toBeFocused()
  await expect(entry).toHaveCSS('box-shadow', /inset/)
  for (const preset of ['blue', 'pink', 'gold', 'dousha', 'dousha-classic', 'grape', 'flame']) {
    await page.getByLabel('Preset', { exact: true }).selectOption(preset)
    for (const mode of ['light', 'dark']) {
      await page.getByLabel('Mode', { exact: true }).selectOption(mode)
      const button = page.getByRole('button', { name: 'Default', exact: true })
      await button.click()
      await expect(button).toHaveCSS('border-width', '0px')
      await expect(button).toHaveCSS('box-shadow', 'none')
    }
  }
})
