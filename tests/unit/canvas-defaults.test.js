import SvgCanvas from '../../packages/svgcanvas/svgcanvas.js'

describe('standalone SVG canvas defaults', () => {
  let container

  beforeEach(() => {
    document.body.innerHTML = '<div id="svg_editor"><div id="workarea"><div id="svgcanvas"></div></div><div id="tools_left"></div></div>'
    container = document.getElementById('svgcanvas')
  })

  afterEach(() => {
    document.body.textContent = ''
  })

  it('creates a usable canvas without configuration', () => {
    const canvas = new SvgCanvas(container)
    expect(canvas.getResolution()).toMatchObject({ w: 640, h: 480 })
    expect(canvas.getStyle()).toMatchObject({
      fill: '#FF0000',
      stroke: '#000000',
      fill_opacity: 1,
      stroke_opacity: 1,
      stroke_width: 5,
      opacity: 1
    })
    const svg = new DOMParser().parseFromString(canvas.getSvgString(), 'image/svg+xml').documentElement
    expect(svg.getAttribute('width')).toBe('640')
    expect(svg.getAttribute('height')).toBe('480')
  })

  it('fills in the missing properties of a partial configuration', () => {
    const canvas = new SvgCanvas(container, {
      dimensions: [320, 240],
      initFill: { opacity: 0.5 },
      initStroke: { width: 2 },
      text: { font_size: 32 },
      initOpacity: 0.75
    })
    expect(canvas.getResolution()).toMatchObject({ w: 320, h: 240 })
    expect(canvas.getStyle()).toMatchObject({
      fill: '#FF0000',
      fill_opacity: 0.5,
      stroke: '#000000',
      stroke_width: 2,
      opacity: 0.75
    })
    expect(canvas.getCurConfig().text).toMatchObject({ stroke_width: 0, font_size: 32, font_family: 'Serif' })
  })
})
