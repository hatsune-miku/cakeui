import { hex } from '../../theme/color'

const transparent = [0, 0, 0, 0] as const
const contexts = new WeakMap<Document, CanvasRenderingContext2D>()
const parsed = new Map<string, readonly number[]>()

/** Lets the browser convert any computed color syntax to sRGB; results are cached by the computed string. */
function channels(owner: Document, color: string) {
  if (color === 'rgba(0, 0, 0, 0)' || color === 'transparent') return transparent
  let value = parsed.get(color)
  if (value) return value
  let context = contexts.get(owner)
  if (!context) {
    const canvas = owner.createElement('canvas')
    canvas.width = canvas.height = 1
    context = canvas.getContext('2d', { willReadFrequently: true })!
    contexts.set(owner, context)
  }
  context.clearRect(0, 0, 1, 1)
  context.fillStyle = 'rgba(0, 0, 0, 0)'
  context.fillStyle = color
  context.fillRect(0, 0, 1, 1)
  value = [...context.getImageData(0, 0, 1, 1).data]
  if (parsed.size >= 256) parsed.clear()
  parsed.set(color, value)
  return value
}

/** Composite solid CSS backgrounds from the component through its ancestors. */
export function componentBackground(element: HTMLElement) {
  const view = element.ownerDocument.defaultView!
  let rgb = [0, 0, 0],
    alpha = 0
  for (let node: HTMLElement | null = element; node && alpha < 0.999; node = node.parentElement) {
    const color = channels(element.ownerDocument, view.getComputedStyle(node).backgroundColor)
    const contribution = (color[3] / 255) * (1 - alpha)
    rgb = rgb.map((value, index) => value + color[index] * contribution)
    alpha += contribution
  }
  return hex(rgb.map((value) => value + 255 * (1 - alpha)))
}
