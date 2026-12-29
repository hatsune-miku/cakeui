export type Size = 'small' | 'medium' | 'large'
export type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger'

export function cx(...values: (string | false | null | undefined)[]) {
  return values.filter(Boolean).join(' ')
}

/**
 * Border-box size of a border-box popup before transforms. Entrance animations may scale the popup,
 * so its client rect is too small while it is being placed.
 */
export function layoutSize(element: HTMLElement) {
  const { width, height } = getComputedStyle(element)
  return {
    width: parseFloat(width) || element.offsetWidth,
    height: parseFloat(height) || element.offsetHeight,
  }
}

export function joinIds(...values: (string | undefined | false)[]) {
  return values.filter(Boolean).join(' ') || undefined
}
