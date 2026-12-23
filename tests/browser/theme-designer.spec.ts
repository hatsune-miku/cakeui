import { readFileSync } from 'node:fs'

import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('Theme Designer copies a built-in template and edits independent light and dark colors live', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/?page=designer')
  await expect(page.getByRole('heading', { name: '把一整套颜色，设计成你的主题。' })).toHaveCount(0)
  await expect(page.locator('.designer-eyebrow, .designer-step, .designer-preview-kicker')).toHaveCount(0)
  await expect(page.locator('.designer-preview-hero h4')).toHaveText('Preview 效果预览')
  const templates = page.getByRole('group', { name: '内置主题模板' })
  await expect(templates.getByRole('button')).toHaveCount(7)
  await expect(templates.getByRole('button', { name: /蓝 blue/, pressed: true })).toBeVisible()
  await templates.getByRole('button', { name: /Flame flame/ }).click()
  await expect(templates.getByRole('button', { name: /Flame flame/, pressed: true })).toBeVisible()
  await expect(page.getByLabel('主题名称', { exact: true })).toHaveValue('我的 Flame')
  await expect(page.getByLabel('主题标识', { exact: true })).toHaveValue('my-flame')
  const preview = page.locator('.designer-preview')
  const previewPrimary = preview.locator('.designer-preview-hero .cake-button[data-variant="primary"]')
  await expect(preview).toHaveCSS('background-color', 'rgb(252, 242, 243)')
  await expect(previewPrimary).toHaveCSS('background-color', 'rgb(197, 45, 79)')
  await expect(page.locator('.designer-color')).toHaveCount(58)
  await expect(page.locator('.designer-reading').last()).toContainText('全部 ≥ 4.5')
  expect((await new AxeBuilder({ page }).include('.demo-designer').analyze()).violations).toEqual([])

  const primary = page.locator('[data-token="--cake-primary"] input[aria-label="主按钮背景色值"]')
  await primary.fill('#3366cc')
  await primary.press('Enter')
  await expect(primary).toHaveValue('#3366cc')
  await expect(previewPrimary).toHaveCSS('background-color', 'rgb(51, 102, 204)')
  await expect(preview).toHaveCSS('--cake-primary', '#3366cc')
  await page.getByLabel('主题名称', { exact: true }).fill('晨焰')
  await expect(preview.locator('.designer-preview-brand b')).toHaveText('晨焰')

  await page.getByRole('button', { name: '深色', exact: true }).click()
  await expect(preview).toHaveCSS('background-color', 'rgb(33, 16, 20)')
  await expect(primary).toHaveValue('#c52d4f')
  await primary.fill('#aa3366')
  await primary.press('Enter')
  await expect(previewPrimary).toHaveCSS('background-color', 'rgb(170, 51, 102)')

  await page.getByRole('button', { name: '浅色', exact: true }).click()
  await expect(primary).toHaveValue('#3366cc')
  await expect(preview).toHaveCSS('background-color', 'rgb(252, 242, 243)')
  await expect(previewPrimary).toHaveCSS('background-color', 'rgb(51, 102, 204)')
  expect(errors).toEqual([])
})

test('Theme Designer exports, imports, applies and persists JSON theme packages', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/?page=designer')
  const templates = page.getByRole('group', { name: '内置主题模板' })
  await templates.getByRole('button', { name: /Flame flame/ }).click()
  await page.getByLabel('主题名称', { exact: true }).fill('晨焰')
  const primary = page.locator('[data-token="--cake-primary"] input[aria-label="主按钮背景色值"]')
  await primary.fill('#3366cc')
  await primary.press('Enter')

  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: '导出 JSON', exact: true }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toBe('my-flame.cakeui-theme.json')
  const pkg = JSON.parse(readFileSync((await download.path())!, 'utf8'))
  expect(pkg).toMatchObject({
    format: 'cakeui-theme',
    version: 1,
    id: 'my-flame',
    name: '晨焰',
    basedOn: 'flame',
    modes: { light: {}, dark: {} },
  })
  expect(Object.keys(pkg.modes.light.tokens)).toHaveLength(111)
  expect(Object.keys(pkg.modes.dark.tokens)).toHaveLength(111)
  expect(pkg.modes.light.tokens['--cake-primary']).toBe('#3366cc')
  expect(pkg.modes.dark.tokens['--cake-primary']).toBe('#c52d4f')
  await expect(page.locator('.designer-status')).toContainText('已导出 my-flame.cakeui-theme.json')

  pkg.name = 'Imported Dawn'
  pkg.id = 'imported-dawn'
  delete pkg.basedOn
  pkg.modes.dark.tokens['--cake-primary'] = '#aa3366'
  const fileInput = page.getByLabel('选择要导入的主题包 JSON')
  await fileInput.setInputFiles({
    name: 'imported-dawn.cakeui-theme.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(pkg)),
  })
  await expect(page.locator('.designer-status')).toContainText(
    '已导入「Imported Dawn」：imported-dawn · light / dark 两套颜色。'
  )
  await expect(page.getByLabel('主题名称', { exact: true })).toHaveValue('Imported Dawn')
  await expect(page.getByLabel('主题标识', { exact: true })).toHaveValue('imported-dawn')
  await expect(page.locator('.designer-template[aria-pressed="true"]')).toHaveCount(0)
  await expect(primary).toHaveValue('#3366cc')

  await page.getByRole('button', { name: '深色', exact: true }).click()
  await expect(primary).toHaveValue('#aa3366')
  const preview = page.locator('.designer-preview')
  await expect(preview).toHaveCSS('background-color', 'rgb(33, 16, 20)')
  await page.getByRole('button', { name: '应用到 Gallery', exact: true }).click()
  await expect(page.locator('.designer-status')).toContainText('已将「Imported Dawn」应用到 Gallery')
  await expect(page.locator('.demo-app')).toHaveAttribute('data-theme', 'package')
  await expect(page.locator('.demo-app')).toHaveAttribute('data-mode', 'dark')
  await expect(page.locator('.demo-app')).toHaveCSS('--cake-primary', '#aa3366')
  await expect(page.locator('.designer-actions .cake-button').last()).toHaveText('已应用到 Gallery')

  await page.reload()
  await expect(page.getByLabel('主题名称', { exact: true })).toHaveValue('Imported Dawn')
  await expect(primary).toHaveValue('#aa3366')
  await expect(page.locator('.demo-app')).toHaveAttribute('data-theme', 'package')
  await expect(page.locator('.demo-app')).toHaveAttribute('data-mode', 'dark')
  await expect(page.locator('.demo-app')).toHaveCSS('--cake-primary', '#aa3366')
  await page.getByRole('button', { name: '切换浅色模式' }).click()
  await expect(page.locator('.demo-app')).toHaveAttribute('data-theme', 'package')
  await expect(page.locator('.demo-app')).toHaveAttribute('data-mode', 'light')
  await expect(page.locator('.demo-app')).toHaveCSS('--cake-primary', '#3366cc')

  await fileInput.setInputFiles({ name: 'broken.json', mimeType: 'application/json', buffer: Buffer.from('{broken') })
  await expect(page.locator('.designer-status')).toContainText('导入失败：Theme package is not valid JSON')
  await expect(page.locator('.designer-status')).toHaveAttribute('role', 'alert')
  await expect(page.getByLabel('主题名称', { exact: true })).toHaveValue('Imported Dawn')
  expect(errors).toEqual([])
})

test('Theme Designer fits narrow 390px and tablet 820px viewports without horizontal overflow', async ({ page }) => {
  for (const width of [390, 820]) {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/?page=designer')
    const templates = page.getByRole('group', { name: '内置主题模板' })
    await templates.getByRole('button', { name: /Flame flame/ }).click()
    await expect(page.locator('.designer-preview')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1)
    await expect(templates.getByRole('button')).toHaveCount(7)
    await page.getByRole('button', { name: '深色', exact: true }).click()
    await expect(page.locator('.designer-preview')).toHaveCSS('background-color', 'rgb(33, 16, 20)')
  }
})
