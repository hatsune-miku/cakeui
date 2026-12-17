export const textTargetClasses = [
  'cake-button',
  'cake-tab',
  'cake-menuitem',
  'cake-tag',
  'cake-textbox',
  'cake-textarea',
  'cake-numberbox',
  'cake-combobox',
  'cake-datepicker-trigger',
  'cake-checkbox',
  'cake-radio',
  'cake-switch',
  'cake-card',
]
export const textTargets = textTargetClasses.map((name) => '.' + name).join(',')

const headings = new Set(['h1', 'h2', 'h3', 'h4', 'legend'])
/** Elements whose presence or text can rename a region. */
export const regionTargets = 'h1, h2, h3, h4, legend, .cake-dialog-header, .cake-dialog-title'

function stableId(element: Element) {
  const id = element.id
  return id && !/(?:^:|_r_|«r|»)/.test(id) ? id : ''
}
function named(element: Element) {
  const labelled = element
    .getAttribute('aria-labelledby')
    ?.split(/\s+/)
    .map((id) => element.ownerDocument.getElementById(id)?.textContent ?? '')
    .join(' ')
  return (element.getAttribute('aria-label') || labelled || element.getAttribute('title') || '').trim()
}
/** Equivalent to `:scope > h1, …, :scope > .cake-dialog-header > .cake-dialog-title` without walking the subtree. */
function heading(parent: Element) {
  for (const child of parent.children) {
    if (headings.has(child.localName)) return child
    if (child.classList.contains('cake-dialog-header'))
      for (const title of child.children) if (title.classList.contains('cake-dialog-title')) return title
  }
  return null
}
/** textContent, but stops once more than 200 visible characters are known; the normalized label is identical. */
function leadingText(element: Element) {
  const walker = element.ownerDocument.createTreeWalker(element, NodeFilter.SHOW_TEXT)
  let text = ''
  let visible = 0
  for (let node = walker.nextNode(); node && visible <= 200; node = walker.nextNode()) {
    text += node.nodeValue
    visible += node.nodeValue!.replace(/\s+/g, '').length
  }
  return text
}
export function componentLabel(element: Element) {
  return (
    named(element) ||
    element.getAttribute('name') ||
    leadingText(element) ||
    element.getAttribute('placeholder') ||
    element.tagName
  )
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 200)
}

export type IdentityContext = ReturnType<typeof identityContext>

/**
 * Identity helpers for one pass over a scope. Ancestor regions, kinds and sibling indexes are cached, so a pass is
 * linear in the number of components; create a new context once the DOM has changed. `referenced` collects the ids
 * whose text names a region through aria-labelledby.
 *
 * Semantic identities survive reordering; ambiguous identical controls are deliberately not guessed. The key format
 * is persisted in theme configs and must not change.
 */
export function identityContext(scope: Element, referenced?: Set<string>) {
  const regions = new Map<Element, readonly string[]>()
  const kinds = new Map<Element, string>()
  const orders = new Map<Element, Map<string, Map<Element, number>>>()
  const paths = new Map<Element, string>()

  function kind(element: Element) {
    let value = kinds.get(element)
    if (value === undefined) {
      value = [...element.classList].find((name) => name.startsWith('cake-')) || element.tagName
      kinds.set(element, value)
    }
    return value
  }
  /** Up to eight innermost named ancestors below the scope, stopping at the first stable id. */
  function ancestors(parent: Element | null): readonly string[] {
    if (!parent || parent === scope) return []
    let value = regions.get(parent)
    if (value) return value
    const id = stableId(parent)
    if (id) value = ['#' + id]
    else {
      if (referenced)
        for (const name of parent.getAttribute('aria-labelledby')?.split(/\s+/) ?? []) referenced.add(name)
      const label = named(parent) || heading(parent)?.textContent?.trim()
      const outer = ancestors(parent.parentElement)
      value = label ? [...outer, label.slice(0, 200)].slice(-8) : outer
    }
    regions.set(parent, value)
    return value
  }
  function explicit(element: Element) {
    const value = element.getAttribute('data-cake-theme-key') || stableId(element)
    return value ? 'key:' + value : ''
  }
  function index(element: Element) {
    const parent = element.parentElement
    if (!parent) return -1
    const name = kind(element)
    let byKind = orders.get(parent)
    if (!byKind) orders.set(parent, (byKind = new Map()))
    let order = byKind.get(name)
    if (!order) {
      order = new Map()
      for (const peer of parent.children)
        if (name.startsWith('cake-') ? peer.classList.contains(name) : peer.tagName === name)
          order.set(peer, order.size)
      byKind.set(name, order)
    }
    return order.get(element) ?? -1
  }

  /** Everything in the identity except the component's own name; a changed region invalidates a remembered key. */
  function region(element: Element) {
    return explicit(element) || JSON.stringify([...ancestors(element.parentElement), kind(element)])
  }
  function key(element: Element) {
    return (
      explicit(element) ||
      'auto:' + JSON.stringify([...ancestors(element.parentElement), kind(element), componentLabel(element)])
    )
  }
  /** Position only breaks ties between controls with the same semantic identity. */
  function position(element: Element): string {
    let value = paths.get(element)
    if (value !== undefined) return value
    const own = kind(element) + ':' + index(element)
    const parent = element.parentElement
    value = parent && parent !== scope ? position(parent) + '/' + own : own
    paths.set(element, value)
    return value
  }
  return { region, key, position }
}
