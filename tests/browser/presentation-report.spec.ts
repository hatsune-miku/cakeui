import { type Locator, type Page, expect, test } from '@playwright/test'

async function open(page: Page, hash = '') {
  await page.goto('/report.html' + hash)
  await expect(page.locator('.cake-report')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}
async function choose(page: Page, label: string) {
  await page.mouse.click(180, 240, { button: 'right' })
  await page.locator('.report-menu button').filter({ hasText: label }).first().click()
}
/** Focus returns to the deck one frame after a button or menu closes; keys sent earlier go nowhere. */
async function deckFocus(page: Page) {
  await expect(page.locator('.presentation-deck:not([inert])')).toBeFocused()
}
/** The page tree and fonts still resize the slide shortly after it appears. */
async function settledBox(target: Locator) {
  let box = await target.boundingBox()
  await expect(async () => {
    const previous = box
    await target.page().waitForTimeout(250)
    box = await target.boundingBox()
    expect(box).toEqual(previous)
  }).toPass()
  return box
}
async function checkVisibleSlides(page: Page, count: number) {
  const slides = page.locator('.cake-slide-deck-page>.report-slide:visible')
  await expect(slides).toHaveCount(count)
  const overflow = await slides.evaluateAll((nodes) =>
    nodes.flatMap((s) => {
      const body = s.querySelector('.cake-slide-content')!
      const bounds = s.getBoundingClientRect()
      return body.scrollHeight > body.clientHeight + 2 ||
        body.scrollWidth > body.clientWidth + 2 ||
        Array.from(body.children).some((e) => e.clientWidth && e.getBoundingClientRect().bottom > bounds.bottom + 2)
        ? [s.getAttribute('aria-label')]
        : []
    })
  )
  expect(overflow).toEqual([])
}
test('report uses the standalone palette, embedded heading face, tree, anchors and flat playback', async ({ page }) => {
  await open(page)
  const sheet = page.locator('.cake-slide-deck-page[data-active=true] .report-slide')
  await expect(sheet).toHaveCSS('background-color', 'rgb(255, 245, 242)')
  await expect(sheet).toHaveCSS('border-radius', '16px')
  await expect(page.locator('.cake-report')).toHaveCSS('background-color', 'rgb(244, 233, 230)')
  await expect(sheet.locator('.cover-lines path')).toHaveCount(6)
  expect(
    await page.evaluate(() =>
      Array.from(document.fonts).some((font) => font.family === 'Smiley Sans' && font.status === 'loaded')
    )
  ).toBe(true)
  await expect(page.locator('.report-counter')).toHaveText('01 / 6')
  await page.keyboard.press('ArrowRight')
  await expect(page).toHaveURL(/#routes$/)
  await expect(sheet.locator('.feature-row')).toHaveCount(3)
  expect(
    await sheet.locator('.cake-slide-header').evaluate((h) => getComputedStyle(h, '::before').backgroundColor)
  ).toBe('rgb(173, 200, 158)')
  await expect(page.locator('.tree-thumbnail .thumbnail-canvas')).toHaveCount(2)
  await page.locator('[data-thumb-id=directions]').click()
  await expect(page.locator('.report-counter')).toHaveText('02.1 / 6')
  await page.reload()
  await expect(page.locator('.report-counter')).toHaveText('02.1 / 6')
  await page.getByRole('button', { name: '返回上级' }).click()
  await deckFocus(page)
  await page.keyboard.press('ArrowRight')
  await expect(page).toHaveURL(/#review$/)
  await choose(page, '平铺播放')
  await expect(page.locator('.deck-wrap')).toHaveAttribute('data-playback', 'flat')
  await deckFocus(page)
  await page.keyboard.press('ArrowLeft')
  await expect(page).toHaveURL(/#directions$/)
  await page.keyboard.press('End')
  await expect(page).toHaveURL(/#end$/)
  await page.keyboard.press('Home')
  for (let i = 1; i <= 9; i++) {
    if (i > 1) await page.keyboard.press('ArrowRight')
    await expect(sheet).toHaveAttribute('data-page', String(i))
    await checkVisibleSlides(page, 1)
  }
  await expect(page.locator('.cake-slide-deck-page .report-plot polyline')).toHaveCount(1)
  await expect(page.locator('.cake-slide-deck-page .report-plot g > g > rect[height]:not([rx])')).toHaveCount(6)
  await choose(page, '树形播放')
  await expect(page.locator('.tree-layout')).toBeVisible()
})
test('report menus, timer, notes, image and fullscreen stay usable together', async ({ page }) => {
  await open(page, '#routes')
  const handle = page.locator('.page-note-handle:visible')
  await expect(handle).toHaveCount(1)
  const before = await settledBox(handle)
  await handle.press('ArrowLeft')
  expect((await handle.boundingBox())!.x).toBeLessThan(before!.x)
  await handle.press('Home')
  await choose(page, '当前页来源')
  await expect(page.getByRole('dialog')).toContainText('步行路线示例')
  await page.keyboard.press('Escape')
  await choose(page, '页面备注')
  await expect(handle).toHaveCount(0)
  await choose(page, '金色')
  await choose(page, '标题字体')
  const smiley = page.getByRole('menuitemradio', { name: /得意黑/ })
  await expect(smiley).toHaveAttribute('aria-checked', 'true')
  await expect(smiley.locator('[data-font-preview]')).toHaveCSS('font-family', /Smiley Sans/)
  await page.getByRole('menuitemradio', { name: /原字体/ }).click()
  await expect(page.locator('.cake-slide-deck-page[data-active=true] .cake-slide-title').first()).not.toHaveCSS(
    'font-family',
    /Smiley Sans/
  )
  await page.reload()
  await expect(page.locator('.cake-report')).toHaveAttribute('data-report-theme', 'gold')
  await expect(page.locator('.cake-report')).toHaveAttribute('data-report-title-font', 'original')
  await page.getByRole('button', { name: '启动' }).click()
  await expect(page.getByRole('timer')).toContainText('00:01')
  await page.getByRole('button', { name: '暂停' }).click()
  await expect(page.locator('.presentation-timer')).toHaveAttribute('data-state', 'paused')
  await page.getByRole('button', { name: '停止' }).click()
  await page.getByRole('button', { name: '全屏', exact: true }).click()
  await expect(page.locator('.deck-wrap:fullscreen')).toHaveCount(1)
  await choose(page, '目录')
  await page.getByRole('dialog').locator('.outline-link').nth(4).click()
  await page.locator('.cake-slide-deck-page[data-active=true] .product-image-button').click()
  await expect(page.locator('dialog img')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: '退出全屏' }).click()
  await expect(page.locator('.deck-wrap:fullscreen')).toHaveCount(0)
})
test('narrow reading and print include each real page once', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page)
  await expect(page.locator('[data-playback=document]')).toBeVisible()
  await checkVisibleSlides(page, 9)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await expect(page.locator('.report-plot-data:visible')).toHaveCount(2)
  await expect(page.locator('.report-plot-data').last().locator('tbody tr').first().locator('td').last()).toHaveText(
    '5'
  )
  await page.getByRole('button', { name: '演示菜单' }).click()
  await page.getByRole('menuitem', { name: '目录' }).click()
  await page.locator('.outline-link').nth(2).click()
  await expect(page).toHaveURL(/#directions$/)
  await page.emulateMedia({ media: 'print' })
  await checkVisibleSlides(page, 9)
  await expect(page.locator('.report-navigator')).toBeHidden()
  await expect(page.locator('.page-note:visible')).toHaveCount(0)
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true })
  expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(9)
})

test('long tables leave room for a lead, takeaway and footer in presentation and print', async ({ page }) => {
  const pages = [
    {
      id: 'schedule',
      type: 'table',
      title: '分段路线',
      lead: '各段时间包含停留和换乘。',
      headers: ['路段', '时长', '沿途设施', '说明'],
      rows: Array.from({ length: 12 }, (_, i) => [
        '第' + (i + 1) + '段 · 河边步道',
        '15 分钟',
        '休息点与饮水处',
        '从桥下步行到下一站',
      ]),
      takeaway: '每隔两段安排一次休息。',
    },
  ]
  await page.route('**/example/report/pages.json*', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: 'export default ' + JSON.stringify(pages),
    })
  )
  await open(page)
  await expect(page.locator('.comparison tbody tr')).toHaveCount(12)
  for (const media of ['screen', 'print'] as const) {
    await page.emulateMedia({ media })
    await checkVisibleSlides(page, 1)
    const takeaway = await page.locator('.takeaway').boundingBox()
    const footer = await page.locator('.cake-slide-footer').boundingBox()
    expect(takeaway!.y + takeaway!.height).toBeLessThanOrEqual(footer!.y + 1)
  }
})

test('column labels wrap without crossing into nearby categories', async ({ page }) => {
  const pages = [
    {
      id: 'regions',
      type: 'bars',
      title: '按站点统计问路次数',
      series: ['上午', '下午'],
      rows: Array.from({ length: 14 }, (_, i) => ['沿河步道第' + (i + 1) + '站出口', i, 2]),
    },
  ]
  await page.route('**/example/report/pages.json*', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: 'export default ' + JSON.stringify(pages),
    })
  )
  await open(page)
  const labels = page.locator('.report-plot text:has(tspan)')
  await expect(labels).toHaveCount(14)
  expect(
    await labels.evaluateAll((nodes) => {
      const rects = nodes.map((n) => n.getBoundingClientRect())
      return rects.slice(1).every((r, i) => r.left > rects[i].right)
    })
  ).toBe(true)
  await checkVisibleSlides(page, 1)
})
