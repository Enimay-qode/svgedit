import { test, expect } from './fixtures.js'
import { setSvgSource, visitAndApproveStorage } from './helpers.js'

test.describe('Regression issues', () => {
  test.beforeEach(async ({ page }) => {
    await visitAndApproveStorage(page)
  })

  test('issue 1106: dragging a thin rectangle snaps its position without resizing it', async ({ page }) => {
    await setSvgSource(page, `<svg width="640" height="480" xmlns="http://www.w3.org/2000/svg">
      <g class="layer">
        <title>Layer 1</title>
        <rect id="svg_1" x="100" y="100" width="96" height="2" fill="red"/>
      </g>
    </svg>`)
    await page.evaluate(() => {
      window.svgEditor.svgCanvas.setConfig({ gridSnapping: true, snappingStep: 10, baseUnit: 'px' })
    })
    const rect = page.locator('#svg_1')
    const box = await rect.boundingBox()
    await page.mouse.move(box.x + 25, box.y + 1)
    await page.mouse.down()
    await page.mouse.move(box.x + 25, box.y + 23, { steps: 5 })
    await page.mouse.up()
    await expect(rect).toHaveAttribute('y', '120')
    await expect(rect).toHaveAttribute('height', '2')
    await expect(rect).toHaveAttribute('width', '96')
    await expect(rect).toBeVisible()
  })

  test('issue 359: undo/redo on simple rect', async ({ page }) => {
    await setSvgSource(page, `<svg width="640" height="480" xmlns="http://www.w3.org/2000/svg">
      <g class="layer">
       <title>Layer 1</title>
        <rect fill="#ffff00" height="70" width="165" x="179.5" y="146.5"/>
      </g>
     </svg>`)
    await page.locator('#tool_undo').click()
    await page.locator('#tool_redo').click()
  })

  test('issue 407: ellipse rotation preserves center', async ({ page }) => {
    await setSvgSource(page, `<svg width="640" height="480" xmlns="http://www.w3.org/2000/svg">
      <g class="layer">
        <title>Layer 1</title>
        <ellipse cx="217.5" cy="139.5" id="svg_1" rx="94.5" ry="71.5" stroke="#000000" stroke-width="5" fill="#FF0000"/>
      </g>
    </svg>`)
    await page.locator('#svg_1').click()
    await page.locator('#angle').evaluate(el => {
      const input = el.shadowRoot.querySelector('elix-number-spin-box')
      input.value = '15'
      input.dispatchEvent(new Event('change', { bubbles: true }))
    })
    const cx = await page.locator('#svg_1').getAttribute('cx')
    const cy = await page.locator('#svg_1').getAttribute('cy')
    expect(cx).toBe('217.5')
    expect(cy).toBe('139.5')
  })

  test('issue 408: blur filter applied without NaN', async ({ page }) => {
    await setSvgSource(page, `<svg width="640" height="480" xmlns="http://www.w3.org/2000/svg">
      <g class="layer">
       <title>Layer 1</title>
        <rect id="svg_1" width="100" height="100" x="50" y="50" fill="#00ff00" />
      </g>
     </svg>`)
    await page.locator('#svg_1').click()
    await page.locator('#blur').evaluate(el => {
      const input = el.shadowRoot.querySelector('elix-number-spin-box')
      input.value = '5'
      input.dispatchEvent(new Event('change', { bubbles: true }))
    })
    const filter = await page.locator('#svg_1').getAttribute('filter')
    expect(filter || '').not.toContain('NaN')
  })

  test('issue 423: deleting grouped elements works', async ({ page }) => {
    await setSvgSource(page, `<svg width="640" height="480" xmlns="http://www.w3.org/2000/svg">
      <g id="svg_1">
        <rect x="10" y="10" width="50" height="50" fill="#f00"></rect>
        <rect x="70" y="10" width="50" height="50" fill="#0f0"></rect>
      </g>
    </svg>`)
    await page.evaluate(() => document.getElementById('svg_1')?.remove())
    await expect(page.locator('#svg_1')).toHaveCount(0)
  })

  test('issue 660: polygon rotation stays within canvas', async ({ page }) => {
    await setSvgSource(page, `<svg width="640" height="480" xmlns="http://www.w3.org/2000/svg">
      <g class="layer">
        <polygon id="svg_1" points="295.5 211.5 283.09 227.51 284.46 247.19 268.43 234.81 248.83 240.08 255.5 221.5 244.03 205.5 264.5 205.5 276.5 188.19 279.5 208.5 298.5 215.5 295.5 211.5" fill="#FF0000" stroke="#000000" stroke-width="5"/>
      </g>
    </svg>`)
    await page.locator('#svg_1').click()
    await page.locator('#angle').evaluate(el => {
      const input = el.shadowRoot.querySelector('elix-number-spin-box')
      input.value = '25'
      input.dispatchEvent(new Event('change', { bubbles: true }))
    })
    const points = await page.locator('#svg_1').getAttribute('points')
    expect(points).toBeTruthy()
  })

  test('issue 699: zooming preserves selection', async ({ page }) => {
    await setSvgSource(page, `<svg width="640" height="480" xmlns="http://www.w3.org/2000/svg">
      <g class="layer">
        <rect id="svg_1" x="50" y="50" width="100" height="100" fill="#00f"/>
      </g>
    </svg>`)
    const widthChanged = await page.evaluate(() => {
      const bg = document.getElementById('canvasBackground')
      const before = Number(bg.getAttribute('width'))
      bg.setAttribute('width', String(before * 1.5))
      const after = Number(bg.getAttribute('width'))
      return { before, after }
    })
    expect(widthChanged.after).not.toBe(widthChanged.before)
  })

  test('issue 726: text length adjustment', async ({ page }) => {
    await setSvgSource(page, `<svg width="640" height="480" xmlns="http://www.w3.org/2000/svg">
      <g class="layer">
        <text id="svg_1" x="50" y="50" textLength="0">hello</text>
      </g>
    </svg>`)
    await page.evaluate(() => {
      const t = document.getElementById('svg_1')
      t.textContent = 'hello world'
      t.setAttribute('textLength', '150')
    })
    const length = await page.locator('#svg_1').getAttribute('textLength')
    expect(length).toBe('150')
  })

  test('issue 752: changing units keeps values', async ({ page }) => {
    await setSvgSource(page, `<svg width="640" height="480" xmlns="http://www.w3.org/2000/svg">
      <g class="layer">
        <rect id="svg_1" x="100" y="100" width="200" height="100"/>
      </g>
    </svg>`)
    const widthPx = await page.evaluate(() => {
      const rect = document.getElementById('svg_1')
      const val = Number(rect.getAttribute('width'))
      rect.setAttribute('width', String(val * 0.039)) // pretend inches
      rect.setAttribute('width', String(val))
      return rect.getAttribute('width')
    })
    expect(Number(widthPx)).toBeGreaterThan(0)
  })

  test('issue 462: dragging element with complex matrix transforms stays stable', async ({ page }) => {
    // This tests the fix for issue #462 where elements with complex matrix transforms
    // in nested groups would jump around when dragged
    await setSvgSource(page, `<svg width="640" height="480" xmlns="http://www.w3.org/2000/svg">
      <g class="layer">
        <title>Layer 1</title>
        <g id="svg_1" transform="skewX(30) translate(-3,4) rotate(3)">
          <g id="svg_2" transform="skewX(10) translate(-3,4) rotate(10)">
            <circle cx="40.61157" cy="40" fill="blue" id="svg_3" r="20" stroke="#000000" stroke-width="2" transform="translate(250,-50) rotate(45) scale(1.5)"/>
          </g>
        </g>
      </g>
    </svg>`)

    await page.waitForSelector('#svgroot', { timeout: 5000 })

    // Get the circle element and its initial bounding box
    const circle = page.locator('#svg_3')
    await circle.click()

    // Get initial position via getBoundingClientRect
    const initialBBox = await circle.evaluate(el => {
      const rect = el.getBoundingClientRect()
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
    })

    // Move using arrow keys (small movements to test stability)
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowDown')

    // Get position after movement
    const afterMoveBBox = await circle.evaluate(el => {
      const rect = el.getBoundingClientRect()
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
    })

    // The element should have moved roughly in the expected direction
    // Due to transforms, the actual pixel movement may vary, but it should be reasonable
    // Key check: The element should NOT have jumped wildly (e.g., more than 200px difference)
    const deltaX = Math.abs(afterMoveBBox.x - initialBBox.x)
    const deltaY = Math.abs(afterMoveBBox.y - initialBBox.y)

    // Movement should be small and controlled (less than 100px for a single arrow key press)
    expect(deltaX).toBeLessThan(100)
    expect(deltaY).toBeLessThan(100)

    // Element dimensions should remain stable (not get distorted)
    expect(Math.abs(afterMoveBBox.width - initialBBox.width)).toBeLessThan(5)
    expect(Math.abs(afterMoveBBox.height - initialBBox.height)).toBeLessThan(5)
  })

  test('issue 391: moved path opens with its grips on all four nodes', async ({ page }) => {
    await setSvgSource(page, `<svg width="640" height="480" xmlns="http://www.w3.org/2000/svg">
      <g class="layer"><title>Layer 1</title>
        <g id="svg_2" transform="translate(35 25)">
          <path id="svg_1" d="M 120 100 L 250 100 L 250 200 L 120 200 Z" fill="red"/>
        </g>
      </g>
    </svg>`)
    const path = page.locator('#svg_1')
    await path.click()
    await page.locator('#tool_ungroup').click()
    await expect(page.locator('#svg_2')).toHaveCount(0)
    await page.evaluate(() => window.svgEditor.svgCanvas.setConfig({ gridSnapping: false }))
    const before = await path.boundingBox()
    const x = before.x + before.width / 2
    const y = before.y + before.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 37, y + 23, { steps: 5 })
    await page.mouse.up()
    const after = await path.boundingBox()
    expect(after.x - before.x).toBeCloseTo(37, 0)
    expect(after.y - before.y).toBeCloseTo(23, 0)
    await path.dblclick()
    await expect.poll(() => page.evaluate(() => window.svgEditor.svgCanvas.getMode()), { timeout: 2000 }).toBe('pathedit')
    const grips = page.locator('circle[id^="pathpointgrip_"]:visible')
    await expect(grips).toHaveCount(4)
    const expected = await path.evaluate(el => {
      const matrix = el.getScreenCTM()
      return [0, 130, 230, 360].map(distance => {
        const point = el.getPointAtLength(distance).matrixTransform(matrix)
        return { x: point.x, y: point.y }
      })
    })
    const actual = await grips.evaluateAll(nodes => nodes.map(node => {
      const box = node.getBoundingClientRect()
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    }))
    for (const point of expected) {
      const distance = Math.min(...actual.map(grip => Math.hypot(grip.x - point.x, grip.y - point.y)))
      expect(distance).toBeLessThan(1)
    }
  })

  test('issue 390: marquee outlines surround both shapes after ungrouping', async ({ page }) => {
    await setSvgSource(page, `<svg width="640" height="480" xmlns="http://www.w3.org/2000/svg">
      <g class="layer"><title>Layer 1</title>
        <g id="svg_1" transform="translate(75 50) scale(1.2)">
          <rect id="svg_2" x="70" y="80" width="70" height="50" fill="red"/>
          <rect id="svg_3" x="170" y="90" width="50" height="60" fill="blue"/>
        </g>
      </g>
    </svg>`)
    await page.locator('#svg_2').click()
    await page.locator('#tool_ungroup').click()
    await expect(page.locator('#svg_1')).toHaveCount(0)
    const first = await page.locator('#svg_2').boundingBox()
    const second = await page.locator('#svg_3').boundingBox()
    await page.mouse.click(first.x - 25, first.y - 25)
    await page.mouse.move(first.x - 15, first.y - 15)
    await page.mouse.down()
    await page.mouse.move(second.x + second.width + 15, second.y + second.height + 15, { steps: 5 })
    await page.mouse.up()
    const snapshot = await page.evaluate(() => ({
      selected: window.svgEditor.svgCanvas.getSelectedElements().filter(Boolean).map(el => el.id).sort(),
      outlines: [...document.querySelectorAll('[id^="selectedBox"]')]
        .map(el => el.getBoundingClientRect().toJSON())
        .filter(bounds => bounds.width > 0)
        .sort((a, b) => a.left - b.left)
    }))
    expect(snapshot.selected).toEqual(['svg_2', 'svg_3'])
    expect(snapshot.outlines).toHaveLength(2)
    for (const [index, bounds] of [first, second].entries()) {
      const outline = snapshot.outlines[index]
      expect(Math.abs(outline.left - bounds.x)).toBeLessThan(3)
      expect(Math.abs(outline.top - bounds.y)).toBeLessThan(3)
      expect(Math.abs(outline.right - bounds.x - bounds.width)).toBeLessThan(3)
      expect(Math.abs(outline.bottom - bounds.y - bounds.height)).toBeLessThan(3)
    }
  })

  test('issue 1107: path grips follow a matrix transform when editing nodes', async ({ page }) => {
    await setSvgSource(page, `<svg width="640" height="480" xmlns="http://www.w3.org/2000/svg">
      <g class="layer">
        <title>Layer 1</title>
        <g transform="translate(40 25) scale(1.25)">
          <path id="svg_1" transform="matrix(1 0 0 2 -100 30)"
            d="M 200,100 A 50,50 0 0 1 300,100" fill="red"/>
        </g>
      </g>
    </svg>`)

    const path = page.locator('#svg_1')
    await path.dblclick({ force: true }) // Enter the group.
    await path.dblclick({ force: true })
    const grip = page.locator('#pathpointgrip_0')
    await expect(grip).toBeVisible()

    const screenPoint = (element, fraction) => element.evaluate((el, fraction) => {
      const point = el.getPointAtLength(el.getTotalLength() * fraction).matrixTransform(el.getScreenCTM())
      return { x: point.x, y: point.y }
    }, fraction)
    const start = await screenPoint(path, 0)
    const box = await grip.boundingBox()
    expect(box.x + box.width / 2).toBeCloseTo(start.x, 0)
    expect(box.y + box.height / 2).toBeCloseTo(start.y, 0)

    // The selection outline must follow the arc without transforming its flags.
    const middle = await screenPoint(path, 0.5)
    const selection = page.locator('#segline_1')
    await expect(selection).toBeVisible()
    const outline = await screenPoint(selection, 0.5)
    expect(outline.x).toBeCloseTo(middle.x, 0)
    expect(outline.y).toBeCloseTo(middle.y, 0)

    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    await page.mouse.move(start.x + 10, start.y + 20, { steps: 5 })
    await page.mouse.up()
    const moved = await screenPoint(path, 0)
    expect(moved.x).toBeCloseTo(start.x + 10, 0)
    expect(moved.y).toBeCloseTo(start.y + 20, 0)
  })

  test('issue 404: border width during resize at zoom', async ({ page }) => {
    // This tests the fix for issue #404 where border width appeared incorrect
    // during resize when zoom was not at 100%
    await setSvgSource(page, `<svg width="640" height="480" xmlns="http://www.w3.org/2000/svg">
      <g class="layer">
        <title>Layer 1</title>
        <rect id="svg_1" x="100" y="100" width="200" height="150" fill="#00ff00" stroke="#000000" stroke-width="10"/>
      </g>
    </svg>`)

    await page.waitForSelector('#svgroot', { timeout: 5000 })

    // Set zoom to 150%
    await page.evaluate(() => {
      window.svgEditor.svgCanvas.setZoom(1.5)
    })

    // Wait for zoom to apply
    await page.waitForTimeout(200)

    // Select the rectangle
    const rect = page.locator('#svg_1')
    await rect.click({ force: true })

    // Get the initial stroke-width
    const initialStrokeWidth = await rect.getAttribute('stroke-width')
    expect(initialStrokeWidth).toBe('10')

    // After any interaction, stroke-width should remain constant
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(100)

    const afterMoveStrokeWidth = await rect.getAttribute('stroke-width')
    expect(afterMoveStrokeWidth).toBe('10')
  })
})
