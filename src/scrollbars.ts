const documents = new WeakMap<Document, { users: number; stop: () => void }>()

/** A scroll event covers wheel, touch, keyboard and native scrollbar dragging. */
export function trackScrollbars(owner: Document) {
  let entry = documents.get(owner)
  if (!entry) {
    const pending = new Map<Element, ReturnType<typeof setTimeout>>()
    function scroll(event: Event) {
      const element = event.target === owner ? owner.scrollingElement : (event.target as Element | null)
      if (
        !element ||
        (element !== owner.scrollingElement && !element.closest('.cake-theme, .cake-slide-deck, .cake-slide-tree'))
      )
        return
      if (!pending.has(element)) element.setAttribute('data-cake-scrolling', '')
      clearTimeout(pending.get(element))
      pending.set(
        element,
        setTimeout(() => {
          element.removeAttribute('data-cake-scrolling')
          pending.delete(element)
        }, 700)
      )
    }
    owner.addEventListener('scroll', scroll, { capture: true, passive: true })
    owner.documentElement.setAttribute('data-cake-auto-scrollbars', '')
    entry = {
      users: 0,
      stop: () => {
        owner.removeEventListener('scroll', scroll, true)
        owner.documentElement.removeAttribute('data-cake-auto-scrollbars')
        for (const [element, timer] of pending) {
          clearTimeout(timer)
          element.removeAttribute('data-cake-scrolling')
        }
      },
    }
    documents.set(owner, entry)
  }
  entry.users++
  return () => {
    if (--entry.users === 0) {
      entry.stop()
      documents.delete(owner)
    }
  }
}
