import { test, expect } from './fixtures.js'
import { setSvgSource, visitAndApproveStorage } from './helpers.js'

test.describe('Tool selection', () => {
  test.beforeEach(async ({ page }) => {
    await visitAndApproveStorage(page)
  })

  test('clicking the canvas blurs a dynamically added spin input', async ({ page }) => {
    await page.locator('.svg_editor').evaluate((editor) => {
      const spinInput = document.createElement('se-spin-input')
      spinInput.id = 'late-spin-input'
      editor.append(spinInput)
    })

    const input = page.locator('#late-spin-input').locator('input')
    await input.focus()
    await expect(input).toBeFocused()
    await page.locator('#svgcanvas').dispatchEvent('mousedown')
    await expect(input).not.toBeFocused()
  })

  test('rectangle tool toggles pressed state', async ({ page }) => {
    const rectTool = page.locator('#tools_rect')
    await expect(rectTool).not.toHaveAttribute('pressed', /./)
    await rectTool.click()
    await expect(rectTool).toHaveAttribute('pressed', /./)
  })
})

test('draws a visible line after selecting a shape with no stroke', async ({ page }) => {
  await visitAndApproveStorage(page)
  await setSvgSource(page, `
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="300">
      <rect id="no-stroke" x="80" y="80" width="100" height="60" fill="red" stroke="none"/>
    </svg>
  `)
  const shape = page.locator('#no-stroke')
  await shape.click()
  const lineTool = page.locator('#tool_line')
  await expect(lineTool).not.toHaveAttribute('disabled', /./)
  await lineTool.click()
  await expect(lineTool).toHaveAttribute('pressed', /./)
  const box = await shape.boundingBox()
  await page.mouse.move(box.x, box.y + box.height + 40)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width, box.y + box.height + 65)
  await page.mouse.up()
  const line = page.locator('#svgcontent line')
  await expect(line).toHaveCount(1)
  await expect(line).not.toHaveCSS('stroke', 'none')
  await expect(line).toHaveCSS('stroke-opacity', '1')
  await expect(shape).toHaveCSS('stroke', 'none')
})

test('draws a freehand path after choosing No Color for the stroke', async ({ page }) => {
  await visitAndApproveStorage(page)
  await page.locator('#palette #js-se-palette [data-rgb="none"]').click({ modifiers: ['Shift'] })
  const freehandTool = page.locator('#tool_fhpath')
  await expect(freehandTool).not.toHaveAttribute('disabled', /./)
  await freehandTool.click()
  await expect(freehandTool).toHaveAttribute('pressed', /./)

  const content = await page.locator('#svgcontent').boundingBox()
  await page.mouse.move(content.x + 80, content.y + 80)
  await page.mouse.down()
  await page.mouse.move(content.x + 130, content.y + 140, { steps: 12 })
  await page.mouse.move(content.x + 190, content.y + 100, { steps: 12 })
  await page.mouse.up()

  const path = page.locator('#svgcontent path')
  await expect(path).toHaveCount(1)
  await expect(path).not.toHaveCSS('stroke', 'none')
  await expect(path).toHaveCSS('stroke-opacity', '1')
})

test('reenables Rectangle when Line restores a stroke', async ({ page }) => {
  await visitAndApproveStorage(page)
  const noColor = page.locator('#palette #js-se-palette [data-rgb="none"]')
  await noColor.click()
  await noColor.click({ modifiers: ['Shift'] })

  const rectTool = page.locator('#tools_rect')
  await expect(rectTool).toHaveAttribute('disabled', /./)
  await page.locator('#tool_line').click()
  await expect(rectTool).not.toHaveAttribute('disabled', /./)
  await rectTool.click()
  await expect(rectTool).toHaveAttribute('pressed', /./)
})

test('keeps Line active when restoring the stroke with a text object selected', async ({ page }) => {
  await visitAndApproveStorage(page)
  await setSvgSource(page, `
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="300">
      <text id="no-stroke-text" x="80" y="80" fill="black" stroke="none">Example label</text>
    </svg>
  `)
  await page.locator('#palette #js-se-palette [data-rgb="none"]').click({ modifiers: ['Shift'] })
  await page.locator('#no-stroke-text').click()
  const lineTool = page.locator('#tool_line')
  await lineTool.click()
  await expect(lineTool).toHaveAttribute('pressed', /./)
})
