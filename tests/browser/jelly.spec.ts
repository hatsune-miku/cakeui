import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('the linked special edition changes shape and type, and leaves other themes alone', async ({ page }) => {
  await page.goto('/?theme=jelly')
  const app = page.locator('.demo-app')
  await expect(app).toHaveAttribute('data-theme', 'jelly')
  await expect(page.getByRole('heading', { name: '软乎乎的果冻特别版' })).toBeVisible()
  await expect(app).toHaveCSS('font-size', '16px')
  const button = page.getByRole('button', { name: '默认按钮', exact: true })
  await expect(button).toHaveCSS('border-top-width', '3px')
  await expect(button).toHaveCSS('box-shadow', /0px 5px 0px 0px$/)
  expect(await page.evaluate(() => localStorage.getItem('cakeui-theme-settings'))).toBeNull()

  // The token page nests every other preset inside the special edition.
  await page.getByRole('button', { name: '设计变量' }).click()
  const nested = page.locator('.demo-token-theme[data-theme="blue"][data-mode="light"] .cake-button')
  await expect(nested).toHaveCSS('border-top-width', '0px')
  await expect(nested).toHaveCSS('box-shadow', 'none')
  await expect(page.locator('.demo-token-theme[data-theme="jelly"][data-mode="light"] .cake-button')).toHaveCSS(
    'border-top-width',
    '3px'
  )

  await page.getByRole('group', { name: '主题配色' }).getByRole('button', { name: '蓝', exact: true }).click()
  await expect(app).toHaveAttribute('data-theme', 'blue')
  await expect(page).not.toHaveURL(/theme=/)
  await page.reload()
  await expect(app).toHaveAttribute('data-theme', 'blue')
})

test('scaling entrances do not move tooltips and menus away from their anchors', async ({ page }) => {
  await page.goto('/?theme=jelly')
  const trigger = page.getByRole('button', { name: '悬停查看提示' })
  await trigger.hover()
  const tip = page.getByRole('tooltip').filter({ hasText: '下载文件' })
  await expect(tip).toBeVisible()
  await tip.evaluate((element) => Promise.all(element.getAnimations().map((animation) => animation.finished)))
  await expect(async () => {
    const anchor = (await trigger.boundingBox())!
    const box = (await tip.boundingBox())!
    expect(Math.abs(anchor.x + anchor.width / 2 - (box.x + box.width / 2))).toBeLessThan(4)
    expect(anchor.y - (box.y + box.height)).toBeGreaterThan(6)
    expect(anchor.y - (box.y + box.height)).toBeLessThan(26)
  }).toPass()

  const target = page.locator('.demo-context-target')
  await target.scrollIntoViewIfNeeded()
  await page.setViewportSize({ width: 1440, height: 700 })
  await target.click({ button: 'right', position: { x: 30, y: 40 } })
  const menu = page.getByRole('menu', { name: '文件操作' })
  await expect(menu).toBeVisible()
  await menu.evaluate((element) => Promise.all(element.getAnimations().map((animation) => animation.finished)))
  const box = (await menu.boundingBox())!
  expect(box.y + box.height).toBeLessThanOrEqual(700)
})

test('one pill slides to the selected tab', async ({ page }) => {
  await page.goto('/?theme=jelly')
  const tabs = page.getByRole('tablist').first()
  const tab = tabs.getByRole('tab').nth(1)
  const offset = () => tabs.evaluate((element) => parseFloat(getComputedStyle(element, '::before').left))
  const before = await offset()
  await tab.click()
  await expect
    .poll(async () => Math.abs((await offset()) - (await tab.evaluate((element: HTMLElement) => element.offsetLeft))))
    .toBeLessThan(1)
  expect(await offset()).toBeGreaterThan(before)
})

test('reduced motion stops loops and entrances', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?theme=jelly')
  await expect(page.getByRole('heading', { name: '软乎乎的果冻特别版' })).toBeVisible()
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  await expect(page.getByLabel('示例加载状态')).toHaveCSS('animation-name', 'none')
})

for (const mode of ['light', 'dark'] as const)
  test(`the special edition passes axe and fits a phone in ${mode} mode`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.addInitScript(
      (value) => localStorage.setItem('cakeui-demo-settings', JSON.stringify({ mode: value })),
      mode
    )
    await page.goto('/?theme=jelly')
    await expect(page.locator('.demo-app')).toHaveAttribute('data-mode', mode)
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    expect(violations).toEqual([])
    await page.setViewportSize({ width: 390, height: 844 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  })
