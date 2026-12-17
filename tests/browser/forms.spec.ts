import { expect, test } from '@playwright/test'

test('form sections, labels and controls share both edges on a touch viewport', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true })
  try {
    await page.goto('/?page=components')
    const form = page.getByRole('form', { name: '工作空间设置' })
    const section = form.getByRole('region', { name: '同步设置' })
    const aligned = section.locator(
      '.cake-form-section-title, .cake-field-label, .cake-combobox, .cake-datepicker-trigger, .cake-numberbox'
    )
    const bounds = await aligned.evaluateAll((nodes) =>
      nodes.map((node) => {
        const { left, right } = node.getBoundingClientRect()
        return [left, right]
      })
    )
    expect(bounds).toHaveLength(7)
    for (const edges of bounds) expect(edges).toEqual(bounds[0])
    const inputs = form.locator(
      '.cake-textbox, .cake-combobox, .cake-numberbox, .cake-textarea, .cake-combobox-search-input, .cake-datepicker-trigger'
    )
    expect(await inputs.count()).toBe(6)
    for (const input of await inputs.all()) {
      expect(await input.evaluate((node) => parseFloat(getComputedStyle(node).fontSize))).toBeGreaterThanOrEqual(16)
    }
    await form.locator('.cake-textbox').focus()
    const scale = await page.evaluate(() => visualViewport!.scale)
    const session = await page.context().newCDPSession(page)
    await session.send('Input.synthesizePinchGesture', { x: 150, y: 320, scaleFactor: 1.7, gestureSourceType: 'touch' })
    expect(await page.evaluate(() => visualViewport!.scale)).toBeCloseTo(scale)
  } finally {
    await page.close()
  }
})
